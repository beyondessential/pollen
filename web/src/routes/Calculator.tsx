import { type ReactNode, useEffect, useState } from "react";

import { Count, CostCaveat, CostSummary, Segmented, Slider, YesNo } from "../components/Cost";
import { Chevron } from "../components/visuals";
import { callPricing, useEdition } from "../edition";
import type { CostBreakdown, CostInput, PricingModelView } from "../types";

type FacilityMode = "bes" | "client" | "mix";

/// The inputs a size can be set by, as the result names them.
const SIZE_INPUTS = [
	["patients", "patients"],
	["facility_servers", "facility servers"],
	["mobile_users", "Tamanu Mobile users"],
] as const;

/// Price a deployment described directly (spec COST, The calculator). The
/// server works out its size from the counts; the services follow the defaults
/// for that size until they are set here.
export default function Calculator({ model }: { model: PricingModelView }) {
	const { pricingPath } = useEdition();
	const [centralBes, setCentralBes] = useState(true);
	const [facilityMode, setFacilityMode] = useState<FacilityMode>("client");
	// One count while the facility servers are all one kind, two for a mix.
	const [facilities, setFacilities] = useState<number | null>(null);
	const [mixBes, setMixBes] = useState<number | null>(null);
	const [mixClient, setMixClient] = useState<number | null>(null);
	const [mobileUsers, setMobileUsers] = useState<number | null>(null);
	const [patients, setPatients] = useState<number | null>(null);
	const [backups, setBackups] = useState(true);
	// Null follows the default for the size; a choice made here stays.
	const [smokeTesting, setSmokeTesting] = useState<boolean | null>(null);
	const [tupaia, setTupaia] = useState<boolean | null>(null);
	const [demoTraining, setDemoTraining] = useState<boolean | null>(null);

	const [cost, setCost] = useState<CostBreakdown | null>(null);
	const [error, setError] = useState<string | null>(null);

	const besFacilities =
		facilityMode === "bes" ? (facilities ?? 0) : facilityMode === "mix" ? (mixBes ?? 0) : 0;
	const clientFacilities =
		facilityMode === "client" ? (facilities ?? 0) : facilityMode === "mix" ? (mixClient ?? 0) : 0;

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
				setError(null);
			})
			.catch((e: unknown) => {
				if (controller.signal.aborted) return;
				// A figure that could not be refreshed is not left standing.
				setCost(null);
				setError(e instanceof Error ? e.message : String(e));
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

	// A mix starts from the count already given, on the side it was given for.
	function chooseFacilityMode(mode: FacilityMode) {
		if (mode === "mix" && facilityMode !== "mix" && mixBes == null && mixClient == null) {
			if (facilityMode === "bes") setMixBes(facilities);
			else setMixClient(facilities);
		}
		setFacilityMode(mode);
	}

	const services = cost?.services;

	return (
		<div className="calc">
			<h1 className="calc-title">Hosting cost calculator</h1>
			<main className="calc-main">
				<div className="card">
					<h3 className="qtitle">Deployment</h3>
					<Field label="Central server">
						<Segmented
							label="Central server"
							options={[
								{ id: "bes", label: "Hosted by BES" },
								{ id: "client", label: "Client hosted" },
							]}
							value={centralBes ? "bes" : "client"}
							onChange={(v) => setCentralBes(v === "bes")}
						/>
					</Field>
					<Field label="Facility servers">
						<div className="calc-stack">
							<Segmented
								label="Facility servers"
								options={[
									{ id: "bes" as const, label: "BES" },
									{ id: "client" as const, label: "Client" },
									{ id: "mix" as const, label: "A mix" },
								]}
								value={facilityMode}
								onChange={chooseFacilityMode}
							/>
							{facilityMode === "mix" ? (
								<div className="calc-counts">
									<label className="calc-count">
										<span>BES</span>
										<Count
											label="BES-hosted facility servers"
											value={mixBes}
											onChange={setMixBes}
											max={model.max_bes_facilities}
											placeholder="0"
										/>
									</label>
									<label className="calc-count">
										<span>Client</span>
										<Count
											label="Client-hosted facility servers"
											value={mixClient}
											onChange={setMixClient}
											placeholder="0"
										/>
									</label>
								</div>
							) : (
								<Count
									label={
										facilityMode === "bes"
											? "BES-hosted facility servers"
											: "Client-hosted facility servers"
									}
									value={facilities}
									onChange={setFacilities}
									max={facilityMode === "bes" ? model.max_bes_facilities : undefined}
									placeholder="0"
								/>
							)}
						</div>
					</Field>
					<Field label="Tamanu Mobile users">
						<div className="calc-stack calc-stack-tight">
							<Count
								label="Tamanu Mobile users"
								value={mobileUsers}
								onChange={setMobileUsers}
								placeholder="0"
							/>
							<p className="cost-hint">
								Tamanu Mobile only. Staff using the desktop app on a tablet don't count.
							</p>
						</div>
					</Field>
					<Field label="Patients with encounters">
						<PatientsInput model={model} value={patients} onChange={setPatients} />
					</Field>
				</div>

				<div className="card">
					<h3 className="qtitle">Services</h3>
					<Field label="BES takes backups">
						<YesNo label="BES takes backups" value={backups} onChange={setBackups} />
					</Field>
					<Field label="Upgrade smoke testing on a clone">
						<YesNo
							label="Upgrade smoke testing on a clone"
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

/// "a", "a and b", "a, b and c".
function list(items: string[]): string {
	return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? "");
}

/// The patient count, with an estimate from the population served for when
/// there is no history to count from.
function PatientsInput({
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
		<div className="calc-stack calc-stack-tight">
			<Count label="Patients with encounters" value={value} onChange={onChange} placeholder="0" />
			<p className="cost-hint">Patients seen at least once. Not everyone registered.</p>
			<button
				type="button"
				className={`calc-disclose${estimating ? " on" : ""}`}
				aria-expanded={estimating}
				onClick={() => setEstimating(!estimating)}
			>
				<Chevron size={14} />
				<span>Estimate from population</span>
			</button>
			{estimating && (
				<div className="estimator">
					<label className="est-q">
						<span className="est-label">Population served</span>
						<Count
							label="Population served"
							value={population}
							onChange={(p) => estimate(p, share)}
							placeholder="0"
						/>
					</label>
					<div className="est-q">
						<span className="est-label">Likely to be seen in Tamanu</span>
						<Slider
							label="Share likely to be seen in Tamanu"
							value={share}
							min={0}
							max={100}
							step={5}
							onChange={(pct) => estimate(population, pct)}
							format={(pct) => `${pct}%`}
						/>
					</div>
				</div>
			)}
		</div>
	);
}

function Field({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="calc-field">
			<span className="calc-label">{label}</span>
			{children}
		</div>
	);
}
