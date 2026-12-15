//! The hosting cost model against the reference fixtures, and the internal
//! pricing endpoints: gating, the calculator, and pricing a plan (spec COST).

mod common;

use std::collections::BTreeMap;

use axum::http::StatusCode;
use common::{PRICING_PATH, run_server};
use pollen_server::pricing::{
	BUNDLED_PRICING, CloneMode, CostBreakdown, CostInput, LineId, PricingConfig,
};
use serde_json::{Value, json};

const FIXTURES: &str = include_str!("fixtures/pricing_cases.json");

/// A fixture input, read as the calculator's request: the reference model's
/// inputs and the endpoint's take the same names and the same defaults.
fn input(v: &Value) -> CostInput {
	serde_json::from_value(v.clone()).unwrap_or_else(|e| panic!("input {v}: {e}"))
}

fn assert_cents(what: &str, actual: f64, expected: f64) {
	assert!(
		(actual - expected).abs() < 0.0051,
		"{what}: got {actual:.4}, expected {expected:.2}"
	);
}

fn bundled() -> PricingConfig {
	PricingConfig::from_ron(BUNDLED_PRICING).unwrap()
}

/// A fixture's parameter override, applied to a copy of the configuration.
fn config_with(overrides: &Value) -> PricingConfig {
	let mut config = bundled();
	for (name, v) in overrides.as_object().into_iter().flatten() {
		let v = v.as_f64().unwrap();
		match name.as_str() {
			"pgro_ops_share" => config.params.pgro_ops_share.value = v,
			other => panic!("fixture overrides {other}, which the harness does not know"),
		}
	}
	config
}

fn id(l: LineId) -> String {
	serde_json::to_value(l)
		.unwrap()
		.as_str()
		.unwrap()
		.to_string()
}

fn line(cost: &CostBreakdown, l: LineId) -> Option<f64> {
	cost.lines.iter().find(|x| x.id == l).map(|x| x.monthly_usd)
}

#[test]
fn matches_every_reference_case_to_the_cent() {
	let fixtures: Value = serde_json::from_str(FIXTURES).unwrap();
	let examples = fixtures["examples"].as_array().unwrap();
	let grid = fixtures["grid"].as_array().unwrap();
	assert_eq!(examples.len(), 15);
	assert_eq!(grid.len(), 864);

	for (i, case) in examples.iter().chain(grid).enumerate() {
		let name = case["name"]
			.as_str()
			.map_or(format!("case {i}"), str::to_string);
		let config = config_with(&case["params_override"]);
		let got = config
			.cost(&input(&case["input"]))
			.unwrap_or_else(|e| panic!("{name}: {e}"));
		let expected = &case["expected"];

		// The size, and the size each input gave on its own.
		assert_eq!(
			got.size.to_lowercase(),
			expected["size"].as_str().unwrap(),
			"{name}: size"
		);
		let size_by = got
			.size_by
			.as_ref()
			.expect("the calculator reports size_by");
		for (k, v) in [
			("patients", &size_by.patients),
			("facility_servers", &size_by.facility_servers),
			("mobile_users", &size_by.mobile_users),
		] {
			assert_eq!(
				v.to_lowercase(),
				expected["size_by"][k].as_str().unwrap(),
				"{name}: size by {k}"
			);
		}

		assert_cents(
			&format!("{name} monthly"),
			got.monthly_usd,
			expected["monthly_usd"].as_f64().unwrap(),
		);
		assert_cents(
			&format!("{name} annual"),
			got.annual_usd,
			expected["annual_usd"].as_f64().unwrap(),
		);

		let lines: BTreeMap<String, f64> = got
			.lines
			.iter()
			.map(|l| (id(l.id), l.monthly_usd))
			.collect();
		let want: BTreeMap<String, f64> = expected["lines"]
			.as_object()
			.unwrap()
			.iter()
			.map(|(k, v)| (k.clone(), v.as_f64().unwrap()))
			.collect();
		assert_eq!(
			lines.keys().collect::<Vec<_>>(),
			want.keys().collect::<Vec<_>>(),
			"{name}: line set"
		);
		for (k, v) in &want {
			assert_cents(&format!("{name} {k}"), lines[k], *v);
		}
		// The breakdown is what the figure is made of.
		let sum: f64 = got.lines.iter().map(|l| l.monthly_usd).sum();
		assert_cents(&format!("{name} sum"), sum, got.monthly_usd);

		// What is displayed adds up: the headline is the sum of the shown
		// lines, and the annual figure is twelve times it.
		assert_eq!(
			got.display.lines.len(),
			got.lines.len(),
			"{name}: display lines"
		);
		let shown: f64 = got.display.lines.iter().sum();
		assert_cents(&format!("{name} displayed sum"), shown, got.display.monthly);
		assert_cents(
			&format!("{name} displayed annual"),
			got.display.monthly * 12.0,
			got.display.annual,
		);
		// And it stays close to the cost: each line is within half a step.
		assert!((got.display.monthly - got.monthly_usd).abs() <= 2.5 * got.lines.len() as f64);
	}
}

#[test]
fn services_default_by_size_and_keep_what_is_set() {
	let config = bundled();
	let services = |v: Value| config.cost(&input(&v)).unwrap().services;

	// Tiny: backups only.
	let tiny = services(json!({ "patients": 500 }));
	assert_eq!(tiny.clone, CloneMode::Off);
	assert!(tiny.backups && !tiny.tupaia && !tiny.demo_training);

	// Above Tiny: everything.
	for v in [
		json!({ "patients": 1000 }),
		json!({ "client_facilities": 2 }),
		json!({ "mobile_users": 1 }),
	] {
		let s = services(v.clone());
		assert_eq!(s.clone, CloneMode::Standard, "{v}");
		assert!(s.backups && s.tupaia && s.demo_training, "{v}");
	}

	// What is set stays set, whichever way the size goes.
	let set = json!({ "clone": "off", "tupaia": false, "demo_training": true, "backups": false });
	for patients in [500, 6000, 150_000] {
		let mut v = set.clone();
		v["patients"] = json!(patients);
		let s = services(v);
		assert_eq!(s.clone, CloneMode::Off);
		assert!(!s.tupaia && s.demo_training && !s.backups);
	}
}

#[test]
fn size_is_the_largest_input_and_client_servers_count_free() {
	let config = bundled();
	// Each cut-off is the top of its size.
	for (v, size) in [
		(json!({ "patients": 999 }), "Tiny"),
		(json!({ "patients": 1000 }), "Small"),
		(json!({ "patients": 100_000 }), "Medium"),
		(json!({ "patients": 100_001 }), "Large"),
		(json!({ "bes_facilities": 1 }), "Tiny"),
		(
			json!({ "bes_facilities": 1, "client_facilities": 1 }),
			"Small",
		),
		(json!({ "client_facilities": 20 }), "Medium"),
		(json!({ "client_facilities": 21 }), "Large"),
		(json!({ "mobile_users": 0 }), "Tiny"),
		(json!({ "mobile_users": 10 }), "Small"),
		(json!({ "mobile_users": 50 }), "Medium"),
		(json!({ "mobile_users": 51 }), "Large"),
	] {
		assert_eq!(config.cost(&input(&v)).unwrap().size, size, "{v}");
	}
	// Client-hosted facility servers size the deployment and cost nothing.
	let got = config
		.cost(&input(&json!({ "patients": 500, "client_facilities": 4 })))
		.unwrap();
	assert_eq!(got.size, "Small");
	assert_eq!(line(&got, LineId::BesFacilities), Some(0.0));
}

#[test]
fn backups_off_leaves_the_clone_alone() {
	let config = bundled();
	let a = config.cost(&input(&json!({ "patients": 23000 }))).unwrap();
	let b = config
		.cost(&input(&json!({ "patients": 23000, "backups": false })))
		.unwrap();
	assert_cents("difference", a.monthly_usd - b.monthly_usd, {
		let db = config.band("Medium").unwrap().db_gb;
		config.backups_share(db) + config.s3_backup_share(db)
	});
	assert!(line(&b, LineId::Clone).is_some());
}

#[test]
fn windows_needs_a_bes_hosted_box_to_cost_anything() {
	let config = bundled();
	// A client-hosted Windows central, Windows facilities beyond the BES-hosted
	// count, and a Windows clone with no clone all cost BES nothing extra.
	let got = config
		.cost(&input(&json!({
			"patients": 6000, "central": "client", "clone": "off", "client_facilities": 3,
			"windows_central": true, "windows_facilities": 3, "windows_clone": true,
		})))
		.unwrap();
	assert!(line(&got, LineId::WindowsExtra).is_none());
}

#[test]
fn clone_uptime_scales_only_compute() {
	let config = bundled();
	let base = input(&json!({ "patients": 6000 }));
	let at = |u: f64| {
		config
			.cost(&CostInput {
				clone_uptime: Some(u),
				..base.clone()
			})
			.unwrap()
			.monthly_usd
	};
	// Always-on equals a standard clone at 100%.
	let always = config
		.cost(&CostInput {
			clone: Some(CloneMode::AlwaysOn),
			..base.clone()
		})
		.unwrap()
		.monthly_usd;
	assert_cents("100%", at(1.0), always);
	assert_cents(
		"30% default",
		at(0.3),
		config.cost(&base).unwrap().monthly_usd,
	);
	assert!(
		config
			.cost(&CostInput {
				clone_uptime: Some(1.5),
				..base
			})
			.is_err()
	);
}

#[test]
fn lines_carry_the_weakest_confidence_they_rest_on() {
	let config = bundled();
	let got = config.cost(&input(&json!({ "patients": 23000 }))).unwrap();
	let tag = |l: LineId| {
		serde_json::to_value(got.lines.iter().find(|x| x.id == l).unwrap().confidence).unwrap()
	};
	// Rates read from price lists.
	assert_eq!(tag(LineId::CentralBox), "Read");
	// Allocations of shared accounts.
	assert_eq!(tag(LineId::PlatformShare), "Estimated");
	assert_eq!(tag(LineId::Clone), "Estimated");
	assert_eq!(tag(LineId::TupaiaReporting), "Estimated");
	// A share of the data cluster, by an estimated database size.
	assert_eq!(tag(LineId::BackupsOpsShare), "Estimated");
}

#[test]
fn refuses_more_bes_hosted_facility_servers_than_it_will_price() {
	let config = bundled();
	let max = config.max_bes_facilities;
	let with = |n: u32| {
		config.cost(&CostInput {
			bes_facilities: n,
			..CostInput::default()
		})
	};
	assert!(with(max).is_ok());
	assert!(with(max + 1).is_err());
	// The client may host as many as it likes: they cost BES nothing.
	assert!(
		config
			.cost(&CostInput {
				client_facilities: 500,
				..CostInput::default()
			})
			.is_ok()
	);
	// A clone that never runs reads as 0%, not -0%.
	let off = config
		.cost(&input(&json!({ "patients": 6000, "clone_uptime": -0.0 })))
		.unwrap();
	let clone = off.lines.iter().find(|l| l.id == LineId::Clone).unwrap();
	assert_eq!(
		clone.detail.as_deref(),
		Some("Compute 0% of the month, storage always")
	);
}

#[test]
fn shows_storage_with_a_thousands_separator() {
	let config = bundled();
	let got = config
		.cost(&input(&json!({ "patients": 150_000 })))
		.unwrap();
	let central = got
		.lines
		.iter()
		.find(|l| l.id == LineId::CentralBox)
		.unwrap();
	assert!(
		central
			.detail
			.as_deref()
			.unwrap()
			.ends_with("1,500\u{a0}GB")
	);
}

#[test]
fn matches_the_figures_the_model_update_publishes() {
	let config = bundled();
	assert_eq!(config.version, "v2.6 (15 Dec 2026)");
	// Central hosted by BES, no BES-hosted facility servers, defaults.
	for (patients, total) in [
		(500, 111.0),
		(6000, 423.0),
		(23000, 960.0),
		(150_000, 1561.0),
	] {
		let got = config
			.cost(&input(&json!({ "patients": patients })))
			.unwrap();
		assert_eq!(got.monthly_usd.round(), total, "{patients}");
	}
	// Tupaia reporting at Tiny, when someone ticks it.
	let tiny = config
		.cost(&input(&json!({ "patients": 500, "tupaia": true })))
		.unwrap();
	assert_cents(
		"tiny tupaia",
		line(&tiny, LineId::TupaiaReporting).unwrap(),
		65.25,
	);
	// The demo/training line is the same at every size.
	assert_cents("demo/training", config.demo_training_usd(), 135.71);
	// Backup storage per size, from S3 usage by database size.
	for (band, usd) in [
		("Tiny", 0.60),
		("Small", 3.01),
		("Medium", 24.11),
		("Large", 37.68),
	] {
		let db = config.band(band).unwrap().db_gb;
		assert_cents(band, config.s3_backup_share(db), usd);
	}
}

#[test]
fn backup_storage_follows_the_backups_share_and_goes_with_it() {
	let config = bundled();
	let on = config.cost(&input(&json!({ "patients": 23000 }))).unwrap();
	let ids: Vec<LineId> = on.lines.iter().map(|l| l.id).collect();
	let ops = ids
		.iter()
		.position(|i| *i == LineId::BackupsOpsShare)
		.unwrap();
	assert_eq!(
		ids[ops + 1],
		LineId::BackupStorage,
		"straight after the ops share"
	);
	let off = config
		.cost(&input(&json!({ "patients": 23000, "backups": false })))
		.unwrap();
	assert!(line(&off, LineId::BackupStorage).is_none());
	assert!(line(&off, LineId::BackupsOpsShare).is_none());
}

#[test]
fn demo_training_is_one_flat_line_that_stands_apart_from_the_rest() {
	let config = bundled();
	let demo = |v: Value| line(&config.cost(&input(&v)).unwrap(), LineId::DemoTraining);
	// The same at every size, and with the central, clone and backups all off.
	for patients in [500, 6000, 23000, 150_000] {
		assert_cents(
			&patients.to_string(),
			demo(json!({ "patients": patients, "demo_training": true })).unwrap(),
			135.71,
		);
	}
	assert_cents(
		"stripped back",
		demo(json!({
			"patients": 150_000, "central": "client", "clone": "off", "backups": false
		}))
		.unwrap(),
		135.71,
	);
	assert!(demo(json!({ "patients": 6000, "demo_training": false })).is_none());

	// After backup storage, before Tupaia reporting.
	let ids: Vec<LineId> = config
		.cost(&input(&json!({ "patients": 23000 })))
		.unwrap()
		.lines
		.iter()
		.map(|l| l.id)
		.collect();
	let at = |l| ids.iter().position(|i| *i == l).unwrap();
	assert_eq!(at(LineId::DemoTraining), at(LineId::BackupStorage) + 1);
	assert_eq!(at(LineId::TupaiaReporting), at(LineId::DemoTraining) + 1);
}

#[test]
fn display_rounds_to_the_configured_step() {
	let config = bundled();
	let got = config.cost(&input(&json!({ "patients": 6000 }))).unwrap();
	// 423.08 a month. Each line rounds to $5 (80, 0, 85, 30, 5, 5, 135, 90)
	// and the headline is their sum, so it adds up on the page.
	assert_eq!(
		got.display.lines,
		vec![80.0, 0.0, 85.0, 30.0, 5.0, 5.0, 135.0, 90.0]
	);
	assert_eq!(got.display.monthly, 430.0);
	assert_eq!(got.display.annual, 5160.0);
	assert_eq!(got.display.currency, "USD");
}

// ── HTTP ────────────────────────────────────────────────────────────────────

#[tokio::test(flavor = "multi_thread")]
async fn endpoints_hide_behind_the_pricing_path() {
	run_server(|server, _conn| async move {
		for fn_ in ["model", "cost", "plan"] {
			let path = format!("/api/pricing/{fn_}");
			server
				.post(&path)
				.json(&json!({}))
				.await
				.assert_status(StatusCode::NOT_FOUND);
			server
				.post(&path)
				.add_header("x-pricing-path", format!("{}x", PRICING_PATH.as_str()))
				.json(&json!({}))
				.await
				.assert_status(StatusCode::NOT_FOUND);
		}
		let model: Value = server
			.post("/api/pricing/model")
			.add_header("x-pricing-path", PRICING_PATH.as_str())
			.json(&json!({}))
			.await
			.json();
		assert_eq!(model["bands"].as_array().unwrap().len(), 4);
		assert_eq!(model["max_bes_facilities"], 20);
		assert_eq!(model["patient_share"], 0.5);
		assert_eq!(model["facility_slider_question"], "hosting_balance");
	})
	.await;
}

#[tokio::test(flavor = "multi_thread")]
async fn calculator_prices_a_deployment_and_sizes_it() {
	run_server(|server, _conn| async move {
		let got: Value = server
			.post("/api/pricing/cost")
			.add_header("x-pricing-path", PRICING_PATH.as_str())
			.json(&json!({
				"patients": 12000, "mobile_users": 20, "central": "bes",
				"bes_facilities": 2, "client_facilities": 2,
			}))
			.await
			.json();
		assert_cents("monthly", got["monthly_usd"].as_f64().unwrap(), 1098.34);
		assert_eq!(got["size"], "Medium");
		assert_eq!(
			got["size_by"],
			json!({ "patients": "Medium", "facility_servers": "Small", "mobile_users": "Medium" })
		);
		assert_eq!(
			got["services"],
			json!({ "clone": "standard", "backups": true, "tupaia": true, "demo_training": true })
		);

		// An empty request is a Tiny deployment with a BES-hosted central.
		let empty: Value = server
			.post("/api/pricing/cost")
			.add_header("x-pricing-path", PRICING_PATH.as_str())
			.json(&json!({}))
			.await
			.json();
		assert_eq!(empty["size"], "Tiny");
		assert_cents("empty", empty["monthly_usd"].as_f64().unwrap(), 111.29);

		server
			.post("/api/pricing/cost")
			.add_header("x-pricing-path", PRICING_PATH.as_str())
			.json(&json!({ "bes_facilities": 21 }))
			.await
			.assert_status(StatusCode::BAD_REQUEST);
	})
	.await;
}

async fn plan_cost(server: &axum_test::TestServer, answers: Value, overrides: Value) -> Value {
	let created: Value = server
		.post("/api/applications/create")
		.json(&json!({}))
		.await
		.json();
	let id = created["id"].as_str().unwrap().to_owned();
	server
		.post("/api/applications/patch")
		.json(&json!({ "id": id, "answers": answers }))
		.await
		.assert_status_ok();
	server
		.post("/api/pricing/plan")
		.add_header("x-pricing-path", PRICING_PATH.as_str())
		.json(&json!({ "id": id, "overrides": overrides }))
		.await
		.json()
}

#[tokio::test(flavor = "multi_thread")]
async fn plan_reads_its_answers() {
	run_server(|server, _conn| async move {
		// Unsized: no figure, and no smallest-size guess.
		let unsized_plan = plan_cost(&server, json!({}), json!({})).await;
		assert!(unsized_plan["cost"].is_null());
		assert!(
			unsized_plan["missing"]
				.as_str()
				.unwrap()
				.contains("first two questions")
		);

		// Medium, everything else assumed: central and facilities are the
		// ruleset's defaults (central hosted by BES, client-hosted facilities),
		// Tupaia and backups default on, and the clone and demo/training
		// follow the size.
		let medium = plan_cost(
			&server,
			json!({ "catchment": "c2", "facilities": "f0" }),
			json!({}),
		)
		.await;
		assert_eq!(medium["size"], "Medium");
		assert_eq!(medium["guess"]["count"], 0);
		assert_eq!(medium["input"]["services"]["clone"], "standard");
		assert_eq!(medium["input"]["services"]["demo_training"], true);
		assert_cents(
			"medium",
			medium["cost"]["monthly_usd"].as_f64().unwrap(),
			960.04,
		);

		// Connected systems do not move the size for pricing, although the
		// ruleset's own size counts them.
		let integrated = plan_cost(
			&server,
			json!({ "catchment": "c0", "facilities": "f0", "integrations": ["lims"] }),
			json!({}),
		)
		.await;
		assert_eq!(integrated["size"], "Tiny");

		// All facility servers hosted by BES: 2-5 facilities guesses three.
		let bes = plan_cost(
			&server,
			json!({ "catchment": "c0", "facilities": "f1", "hosting_where": "allbes", "tupaia": "no" }),
			json!({}),
		)
		.await;
		assert_eq!(bes["guess"]["count"], 3);
		assert_eq!(bes["input"]["bes_facilities"], 3);
		assert_eq!(bes["input"]["services"]["tupaia"], false);

		// A mix of both is half the all-BES guess: 6-20 facilities guesses ten.
		let mix = plan_cost(
			&server,
			json!({ "catchment": "c0", "facilities": "f2", "hosting_where": "mix", "tupaia": "no" }),
			json!({}),
		)
		.await;
		assert_eq!(mix["guess"]["count"], 5);
		assert_eq!(mix["guess"]["total"], 10);

		// A setting can have BES host no more than there are facility servers.
		let capped = plan_cost(
			&server,
			json!({ "catchment": "c0", "facilities": "f1", "hosting_where": "mix", "tupaia": "no" }),
			json!({ "bes_facilities": 15 }),
		)
		.await;
		assert_eq!(capped["guess"]["total"], 3);
		assert_eq!(capped["input"]["bes_facilities"], 3);

		// Overrides change the figure without touching the plan.
		let overridden = plan_cost(
			&server,
			json!({ "catchment": "c0", "facilities": "f1", "hosting_where": "allbes", "tupaia": "no" }),
			json!({ "bes_facilities": 1, "clone": "off" }),
		)
		.await;
		assert_eq!(overridden["guess"]["count"], 3);
		assert_eq!(overridden["input"]["bes_facilities"], 1);
		assert_cents(
			"override",
			overridden["cost"]["monthly_usd"].as_f64().unwrap(),
			320.70,
		);

		// Client-hosted central; Tupaia left open is noted, and left out.
		let open = plan_cost(
			&server,
			json!({ "catchment": "c0", "facilities": "f0", "central": "clienthosted", "tupaia": "unsure" }),
			json!({}),
		)
		.await;
		assert_eq!(open["input"]["central_bes"], false);
		assert_eq!(open["open"][0]["id"], "tupaia_reporting");
		assert_eq!(open["open"][0]["included"], false);
		// Shown as the breakdown shows it: $65.25 for a Tiny to the nearest step.
		assert_eq!(open["open"][0]["display_monthly"], 65.0);

		// A Tiny plan has no clone or demo/training unless the pricer adds them.
		let tiny = plan_cost(
			&server,
			json!({ "catchment": "c0", "facilities": "f0", "tupaia": "no", "backup_capability": "no" }),
			json!({}),
		)
		.await;
		assert_eq!(tiny["input"]["services"]["backups"], false);
		assert_eq!(tiny["input"]["services"]["clone"], "off");
		assert_eq!(tiny["input"]["services"]["demo_training"], false);
		assert_cents(
			"tiny",
			tiny["cost"]["monthly_usd"].as_f64().unwrap(),
			110.15,
		);

		// Backups off drops only the backups share: a clone set by the
		// pricer stays.
		let clone = plan_cost(
			&server,
			json!({ "catchment": "c0", "facilities": "f0", "tupaia": "no", "backup_capability": "no" }),
			json!({ "clone": "standard" }),
		)
		.await;
		assert_cents(
			"no backups, clone",
			clone["cost"]["monthly_usd"].as_f64().unwrap(),
			194.12,
		);

		// Declining demo/training above Tiny takes only its line off, and the
		// setting is the pricer's own, not the plan's.
		let declined = plan_cost(
			&server,
			json!({ "catchment": "c1", "facilities": "f0", "tupaia": "no", "backup_capability": "no" }),
			json!({ "demo_training": false }),
		)
		.await;
		assert_eq!(declined["size"], "Small");
		assert_eq!(declined["input"]["services"]["demo_training"], false);
		assert_cents(
			"no demo",
			declined["cost"]["monthly_usd"].as_f64().unwrap(),
			194.12,
		);
	})
	.await;
}
