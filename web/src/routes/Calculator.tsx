import { type ReactNode, useEffect, useState } from "react";

import { ApiError } from "../api";
import { Count, CostCaveat, CostSummary, Segmented, Slider, YesNo } from "../components/Cost";
import { Chevron } from "../components/visuals";
import { callPricing, useEdition } from "../edition";
import type { CostBreakdown, CostInput, PricingModelView } from "../types";

/// Who hosts the facility servers.
type Hosting = "bes" | "client" | "mix";

/// The inputs a size can be set by, as the result names them.
const SIZE_INPUTS = [
	["patients", "patients"],
	["facility_servers", "facility servers"],
	["mobile_users", "Tamanu Mobile users"],
] as const;

/// Price a deployment described directly (spec COST, The calculator). The
/// facility servers are counted once, then split by who hosts them. The server
/// works out its size from the counts; the services follow the defaults for
/// that size until they are set here.
export default function Calculator({ model }: { model: PricingModelView }) {
	const { pricingPath } = useEdition();
	const [centralBes, setCentralBes] = useState(true);
	const [hosting, setHosting] = useState<Hosting>("client");
	// Every facility server, whoever hosts it. Stays as entered when the hosting changes.
	const [facilities, setFacilities] = useState<number | null>(null);
	// How many of them are hosted by BES, for a mix.
	const [mixBes, setMixBes] = useState<number | null>(null);
	const [mobileUsers, setMobileUsers] = useState<number | null>(null);
	const [patients, setPatients] = useState<number | null>(null);
	const [backups, setBackups] = useState(true);
	// Null follows the default for the size; a choice made here stays.
	const [smokeTesting, setSmokeTesting] = useState<boolean | null>(null);
	const [tupaia, setTupaia] = useState<boolean | null>(null);
	const [demoTraining, setDemoTraining] = useState<boolean | null>(null);

	const [cost, setCost] = useState<CostBreakdown | null>(null);
	const [error, setError] = useState<string | null>(null);
	// The services as last priced, so a request that fails leaves the service
	// controls reading as they did.
	const [services, setServices] = useState<CostBreakdown["services"] | null>(null);

	const total = facilities ?? 0;
	const besFacilities = hosting === "bes" ? total : hosting === "mix" ? Math.min(mixBes ?? 0, total) : 0;
	const clientFacilities = total - besFacilities;

	useEffect(() => {
		if (!pricingPath) return;
		const controller = new AbortController();
		const input: CostInput = {
			patients: patients ?? 0,
			mobile_users: mobileUsers ?? 0,
			central: centralBes ? "bes" : "client",
			bes_facilities: besFacilities,
			client_facilities: clientFacilities,
			clone: smokeTesting == null ? null : smokeTesting ? "standard" : "off",
			clone_uptime: null,
			backups,
			tupaia,
			demo_training: demoTraining,
			windows_central: false,
			windows_facilities: 0,
			windows_clone: false,
		};
		callPricing(pricingPath, "cost", input, controller.signal)
			.then((c) => {
				setCost(c);
				setServices(c.services ?? null);
				setError(null);
			})
			.catch((e: unknown) => {
				if (controller.signal.aborted) return;
				// A figure that could not be refreshed is not left standing.
				setCost(null);
				setError(unpricedReason(e));
			});
		return () => controller.abort();
	}, [
		pricingPath,
		patients,
		mobileUsers,
		centralBes,
		besFacilities,
		clientFacilities,
		smokeTesting,
		backups,
		tupaia,
		demoTraining,
	]);

	return (
		<div className="calc">
			<h1 className="calc-title">Hosting cost calculator</h1>
			<main className="calc-main">
				<div className="card">
					<h3 className="qtitle">Deployment</h3>
					<Field label="Central server">
						<Segmented
							label="Central server"
							thirds
							options={[
								{ id: "bes", label: "Hosted by BES" },
								{ id: "client", label: "Client hosted" },
							]}
							value={centralBes ? "bes" : "client"}
							onChange={(v) => setCentralBes(v === "bes")}
						/>
					</Field>
					<Field label="Facility servers">
						<Count label="Facility servers" value={facilities} onChange={setFacilities} placeholder="0" />
					</Field>
					<div className="calc-subs">
						<Field label="Hosted by">
							<Segmented
								label="Facility servers hosted by"
								options={[
									{ id: "bes" as const, label: "BES" },
									{ id: "client" as const, label: "Client" },
									{ id: "mix" as const, label: "A mix" },
								]}
								value={hosting}
								onChange={setHosting}
							/>
						</Field>
						{hosting === "mix" && (
							<Field label="Hosted by BES">
								<div className="calc-inline">
									<Count
										label="Facility servers hosted by BES"
										value={mixBes == null ? null : Math.min(mixBes, total)}
										onChange={setMixBes}
										max={total}
										placeholder="0"
									/>
									<span className="calc-derived">{clientFacilities.toLocaleString("en-NZ")} client hosted</span>
								</div>
							</Field>
						)}
					</div>
					<Field label="Tamanu Mobile users">
						<div className="calc-stack calc-stack-tight">
							<Count
								label="Tamanu Mobile users"
								value={mobileUsers}
								onChange={setMobileUsers}
								placeholder="0"
							/>
							<p className="cost-hint">Excludes staff using the desktop app on a tablet.</p>
						</div>
					</Field>
					<PatientsFields model={model} value={patients} onChange={setPatients} />
				</div>

				<div className="card">
					<h3 className="qtitle">Services</h3>
					<Field label="BES takes backups">
						<YesNo label="BES takes backups" value={backups} onChange={setBackups} />
					</Field>
					<Field label="Smoke testing clone">
						<YesNo
							label="Smoke testing clone"
							value={smokeTesting ?? (services != null && services.clone !== "off")}
							onChange={setSmokeTesting}
						/>
					</Field>
					<Field label="Demo/training environment">
						<YesNo
							label="Demo/training environment"
							value={demoTraining ?? services?.demo_training ?? false}
							onChange={setDemoTraining}
						/>
					</Field>
					<Field label="Tupaia reporting">
						<YesNo
							label="Tupaia reporting"
							value={tupaia ?? services?.tupaia ?? false}
							onChange={setTupaia}
						/>
					</Field>
				</div>
			</main>

			<aside className="calc-result">
				<div className="card">
					<CostSummary cost={cost} missing={error} size={cost && <SizeNote cost={cost} model={model} />} />
					<CostCaveat cost={cost} />
				</div>
			</aside>
		</div>
	);
}

/// The deployment's size, and which inputs set it. At the smallest size no
/// input has set anything.
function SizeNote({ cost, model }: { cost: CostBreakdown; model: PricingModelView }) {
	const by = cost.size_by;
	const setBy =
		by && cost.size !== model.bands[0]?.name
			? SIZE_INPUTS.filter(([k]) => by[k] === cost.size).map(([, label]) => label)
			: [];
	return (
		<span className="cost-size">
			<span>
				Deployment size: <strong>{cost.size}</strong>
			</span>
			{setBy.length > 0 && <span className="cost-size-by">Set by {list(setBy)}</span>}
		</span>
	);
}

/// Why there is no figure: the model's own reason where it refused what was
/// entered, and one plain message for anything else.
function unpricedReason(e: unknown): string {
	const detail = e instanceof ApiError && e.status === 400 ? e.detail : null;
	const title =
		detail != null && typeof detail === "object" && "title" in detail ? detail.title : null;
	if (typeof title !== "string") return "The cost could not be worked out.";
	const reason = title.replace(/^invalid request:\s*/, "");
	return `${reason.charAt(0).toUpperCase()}${reason.slice(1)}.`;
}

/// "a", "a and b", "a, b and c".
function list(items: string[]): string {
	return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? "");
}

/// The patient count, with an estimate from the population served for when
/// there is no history to count from. The estimate's inputs are rows of the
/// card's own grid, grouped under the count they fill in.
function PatientsFields({
	model,
	value,
	onChange,
}: {
	model: PricingModelView;
	value: number | null;
	onChange: (v: number | null) => void;
}) {
	const [estimating, setEstimating] = useState(false);
	const [population, setPopulation] = useState<number | null>(null);
	const [share, setShare] = useState(Math.round(model.patient_share * 100));

	function estimate(pop: number | null, pct: number) {
		setPopulation(pop);
		setShare(pct);
		if (pop != null) onChange(Math.round((pop * pct) / 100));
	}

	return (
		<>
			<Field label="Patients seen in Tamanu">
				<div className="calc-stack calc-stack-tight">
					<Count label="Patients seen in Tamanu" value={value} onChange={onChange} placeholder="0" />
					<p className="cost-hint">With at least one encounter, not everyone registered.</p>
					<button
						type="button"
						className={`calc-disclose${estimating ? " on" : ""}`}
						aria-expanded={estimating}
						onClick={() => setEstimating(!estimating)}
					>
						<span>Estimate from population</span>
						<Chevron size={14} />
					</button>
				</div>
			</Field>
			{estimating && (
				<div className="calc-subs">
					<Field label="Population served">
						<Count
							label="Population served"
							value={population}
							onChange={(p) => estimate(p, share)}
							placeholder="0"
						/>
					</Field>
					<Field label="Likely seen in Tamanu" top>
						<Slider
							label="Share likely to be seen in Tamanu"
							fromStart
							value={share}
							min={0}
							max={100}
							step={5}
							onChange={(pct) => estimate(population, pct)}
							format={(pct) => `${pct}%`}
						/>
					</Field>
				</div>
			)}
		</>
	);
}

/// A labelled row of the card's grid. Rows that belong to the field above them
/// sit together in a `calc-subs` group. `top` lines a row's label up with the
/// top of its control.
function Field({ label, top, children }: { label: string; top?: boolean; children: ReactNode }) {
	return (
		<div className={`calc-field${top ? " calc-top" : ""}`}>
			<span className="calc-label">{label}</span>
			{children}
		</div>
	);
}
