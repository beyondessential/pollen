import type { Page } from "@playwright/test";

import { PRICING_PATH } from "./fixture";
import { expect, test } from "./test-fixtures";

const BASE = `/${PRICING_PATH}`;

async function answer(page: Page, question: string, option: string) {
	const card = page.locator(".card", { hasText: question });
	const patched = page.waitForResponse((r) => r.url().includes("/api/applications/patch"));
	await card.getByRole("button", { name: option }).first().click();
	await patched;
}

test("the calculator prices its inputs and follows each control", async ({ page }) => {
	await page.goto(BASE);
	await expect(page.getByRole("heading", { name: "Hosting cost calculator" })).toBeVisible();

	const figure = page.locator(".calc-result .cost-v");
	const lines = page.locator(".calc-result .cost-lines");
	const size = page.locator(".calc-result .cost-size");
	const group = (name: string) => page.getByRole("radiogroup", { name, exact: true });
	const count = (name: string) => page.getByRole("spinbutton", { name, exact: true });

	// Nothing entered: a Tiny deployment with its central hosted by BES and only
	// backups among the services, which round to nothing (80 and 30).
	await expect(figure).toHaveText("$110");
	await expect(page.locator(".calc-result .cost-annual")).toHaveText("$1,320 a year");
	await expect(size).toHaveText("Deployment size: Tiny");
	await expect(page.locator(".calc-result .cost-caveat")).toContainText("Model v2.6 (15 Dec 2026)");
	await expect(group("Tupaia reporting").getByRole("radio", { name: "No" })).toBeChecked();
	await expect(group("Smoke testing clone").getByRole("radio", { name: "No" })).toBeChecked();
	await expect(page.getByText("BES cloud")).toHaveCount(0);
	await expect(page.getByRole("button", { name: "Estimate size" })).toHaveCount(0);

	// Patients set the size, and the services come on above Tiny. Each line
	// rounds to $5 (285, 180, 30, 20, 25, 135, 285) and the headline is their sum.
	await count("Patients seen in Tamanu").fill("23000");
	await expect(size).toHaveText("Deployment size: MediumSet by patients");
	await expect(figure).toHaveText("$960");
	await expect(group("Tupaia reporting").getByRole("radio", { name: "Yes" })).toBeChecked();
	await expect(lines.locator("li", { hasText: "Tupaia reporting" })).toHaveText(/^Tupaia reporting\$\d+Estimate$/);
	await expect(lines.locator("li", { hasText: "Platform share" })).toContainText("Estimate");

	await group("Tupaia reporting").getByRole("radio", { name: "No" }).click();
	await expect(figure).toHaveText("$675");

	// Backups off removes only the backups share; the clone stays.
	await group("BES takes backups").getByRole("radio", { name: "No" }).click();
	await expect(figure).toHaveText("$630");
	await expect(lines).toContainText("Smoke testing clone");
	await expect(lines).not.toContainText("Backups and clone feeding");

	// Without smoke testing there is no clone.
	await group("Smoke testing clone").getByRole("radio", { name: "No" }).click();
	await expect(lines).not.toContainText("Smoke testing clone");

	// A client-hosted central drops the central server.
	await group("Central server").getByRole("radio", { name: "Client hosted" }).click();
	await expect(lines).not.toContainText("Central server");

	// The demo/training environment stands apart from all of that (platform
	// share 30 and demo 135 are what is left), and can be declined.
	await expect(figure).toHaveText("$165");
	await group("Demo/training environment").getByRole("radio", { name: "No" }).click();
	await expect(figure).toHaveText("$30");

	// A choice made by hand stays when the size changes.
	await count("Patients seen in Tamanu").fill("6000");
	await expect(size).toContainText("Small");
	await expect(group("Tupaia reporting").getByRole("radio", { name: "No" })).toBeChecked();
	await expect(group("Demo/training environment").getByRole("radio", { name: "No" })).toBeChecked();
});

test("the calculator sizes a deployment from its facility servers and mobile users", async ({ page }) => {
	await page.goto(BASE);
	const lines = page.locator(".calc-result .cost-lines");
	const size = page.locator(".calc-result .cost-size");
	const group = (name: string) => page.getByRole("radiogroup", { name, exact: true });
	const count = (name: string) => page.getByRole("spinbutton", { name, exact: true });

	// Facility servers hosted by BES are priced and size the deployment.
	await count("Facility servers").fill("3");
	await group("Facility hosting").getByRole("radio", { name: "BES", exact: true }).click();
	await expect(size).toHaveText("Deployment size: SmallSet by facility servers");
	await expect(lines).toContainText("3 × t4g.medium");

	// A mix keeps the total and starts at an even split, which its slider moves.
	const slider = page.getByRole("slider", { name: "Facility servers hosted by BES" });
	const split = page.locator(".calc-main .slider-v");
	await expect(slider).toHaveCount(0);
	await group("Facility hosting").getByRole("radio", { name: "A mix" }).click();
	await expect(count("Facility servers")).toHaveValue("3");
	await expect(split).toHaveText("2 of 3 hosted by BES");
	await expect(lines).toContainText("2 × t4g.medium");
	await slider.fill("1");
	await expect(split).toHaveText("1 of 3 hosted by BES");
	await expect(lines).not.toContainText("2 × t4g.medium");

	// The total sizes it whoever hosts the servers, and the split stays as set.
	await count("Facility servers").fill("7");
	await expect(size).toHaveText("Deployment size: MediumSet by facility servers");
	await expect(split).toHaveText("1 of 7 hosted by BES");

	// Client hosted prices none, though they still count.
	await group("Facility hosting").getByRole("radio", { name: "Client", exact: true }).click();
	await expect(lines).not.toContainText("BES-hosted facility servers");
	await expect(size).toContainText("Medium");

	// Mobile users, and only Tamanu Mobile users.
	await expect(page.getByText("Excludes staff using the desktop app on a tablet.")).toBeVisible();
	await count("Tamanu Mobile users").fill("60");
	await expect(size).toHaveText("Deployment size: LargeSet by Tamanu Mobile users");
	await count("Tamanu Mobile users").fill("5");
	await expect(size).toHaveText("Deployment size: MediumSet by facility servers");

	// More BES-hosted facility servers than the model prices is said plainly in
	// place of a figure, and the service controls keep reading as they did.
	await count("Facility servers").fill("25");
	await expect(group("Tupaia reporting").getByRole("radio", { name: "Yes" })).toBeChecked();
	await group("Facility hosting").getByRole("radio", { name: "BES", exact: true }).click();
	await expect(page.locator(".calc-result")).toContainText(
		"At most 20 BES-hosted facility servers can be priced.",
	);
	await expect(page.locator(".calc-result .cost-v")).toHaveCount(0);
	await expect(group("Tupaia reporting").getByRole("radio", { name: "Yes" })).toBeChecked();

	// A mix says the same past the limit, never pricing fewer than were entered,
	// and prices again within it. Its slider ends at the count.
	await group("Facility hosting").getByRole("radio", { name: "A mix" }).click();
	await expect(slider).toHaveAttribute("max", "25");
	await slider.fill("21");
	await expect(split).toHaveText("21 of 25 hosted by BES");
	await expect(page.locator(".calc-result")).toContainText(
		"At most 20 BES-hosted facility servers can be priced.",
	);
	await slider.fill("20");
	await expect(lines).toContainText("20 × t4g.medium");
});

test("the calculator estimates patients from the population served", async ({ page }) => {
	await page.goto(BASE);
	const size = page.locator(".calc-result .cost-size");
	const patients = page.getByRole("spinbutton", { name: "Patients seen in Tamanu", exact: true });

	await page.getByRole("button", { name: "Estimate from population" }).click();
	const share = page.getByRole("slider", { name: "Share likely to be seen in Tamanu" });
	// The configured starting share.
	await expect(share).toHaveValue("50");
	await page.getByRole("spinbutton", { name: "Population served" }).fill("40000");
	await expect(patients).toHaveValue("20000");
	await expect(size).toContainText("Medium");
	await share.fill("25");
	await expect(patients).toHaveValue("10000");
	await expect(size).toContainText("Small");

	// The count can still be typed over.
	await patients.fill("500");
	await expect(size).toHaveText("Deployment size: Tiny");
});

test("a priced plan keeps a running cost beside the questions", async ({ page }) => {
	await page.goto(`${BASE}/new`);
	await expect(page).toHaveURL(new RegExp(`${BASE}/a/`));
	const rail = page.locator(".rail");
	await expect(rail.locator(".cost-v")).toHaveCount(0);
	await expect(rail).toContainText("Answer the first two questions to see a cost.");
	// Nothing to adjust until there is a figure.
	await expect(rail.getByRole("radiogroup", { name: "Smoke testing clone" })).toHaveCount(0);

	await answer(page, "How many people does the health system serve?", "Under 1,000");
	await answer(page, "How many facilities will use Tamanu?", "One");
	await answer(page, "Do you want dashboards and reporting?", "No, Tamanu only");
	// Tiny, central hosted by BES, client-hosted facilities, backups, and no
	// clone or demo/training at Tiny (80 and 30).
	await expect(rail.locator(".cost-v")).toHaveText("$110");
	const smoke = rail.getByRole("radiogroup", { name: "Smoke testing clone" });
	const demo = rail.getByRole("radiogroup", { name: "Demo/training environment" });
	await expect(smoke.getByRole("radio", { name: "No" })).toBeChecked();
	await expect(demo.getByRole("radio", { name: "No" })).toBeChecked();

	// No slider until facility servers are a mix; the balance question is
	// replaced by it, never shown alongside.
	const slider = page.getByRole("slider", { name: "Facility servers hosted by BES" });
	await expect(slider).toHaveCount(0);
	await answer(page, "Where should the facility servers run?", "A mix of both");
	await expect(page.getByRole("heading", { name: "Roughly what balance?" })).toHaveCount(0);
	await expect(
		page.getByRole("heading", { name: "How many facility servers does BES host?" }),
	).toBeVisible();
	// One facility, half of it hosted by BES: one server (80, 70, 30).
	await expect(slider).toHaveValue("1");
	await expect(rail.locator(".cost-v")).toHaveText("$180");

	// Settings belong to the pricer: they move the figure, not the plan.
	await expect(page.locator(".slider-v")).toHaveText("1 of 1 hosted by BES");
	await slider.fill("0");
	await expect(rail.locator(".cost-v")).toHaveText("$110");
	await slider.fill("1");
	await expect(rail.locator(".cost-v")).toHaveText("$180");
	await expect(page.getByRole("button", { name: "Use 1" })).toBeVisible();
	await smoke.getByRole("radio", { name: "Yes" }).click();
	await expect(rail.locator(".cost-v")).toHaveText("$265");

	// The demo/training environment is the pricer's to switch, not the plan's.
	await demo.getByRole("radio", { name: "Yes" }).click();
	await expect(rail.locator(".cost-v")).toHaveText("$400");
	await demo.getByRole("radio", { name: "No" }).click();
	await expect(rail.locator(".cost-v")).toHaveText("$265");

	// A facility count setting is let go when the count it was made for
	// changes; the service settings stay as set.
	await slider.fill("0");
	await answer(page, "How many facilities", "2 - 5");
	await expect(slider).toHaveAttribute("max", "3");
	await expect(slider).toHaveValue("2");
	await expect(page.getByRole("button", { name: /^Use \d/ })).toHaveCount(0);
	await expect(smoke.getByRole("radio", { name: "Yes" })).toBeChecked();
	await expect(demo.getByRole("radio", { name: "No" })).toBeChecked();
	// Small: 80, 140, 85, 30, 5, 5.
	await expect(rail.locator(".cost-v")).toHaveText("$345");

	// Leaving the mix takes the slider, and its setting, out of the figure.
	await answer(page, "Where should the facility servers run?", "All client hosted");
	await expect(slider).toHaveCount(0);
	await expect(rail.locator(".cost-v")).toHaveText("$205");
});

test("a wrong path is not found, and the public wizard shows no figure", async ({ page }) => {
	await page.goto("/not-the-pricing-path-at-all");
	await expect(page.getByText("Not found.")).toBeVisible();

	await page.goto("/");
	await expect(page).toHaveURL(/\/a\//);
	await answer(page, "How many people does the health system serve?", "Under 1,000");
	await answer(page, "How many facilities will use Tamanu?", "One");
	await expect(page.locator(".rail")).not.toContainText("$");
	await expect(page.locator(".cost")).toHaveCount(0);
});

test("copy link on a plan never carries the internal address", async ({ page, context }) => {
	await context.grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.goto(`${BASE}/new`);
	await expect(page).toHaveURL(new RegExp(`${BASE}/a/`));
	const id = page.url().split("/a/")[1];
	await answer(page, "How many people does the health system serve?", "Under 1,000");
	await answer(page, "How many facilities will use Tamanu?", "One");
	await page.getByRole("button", { name: /Finalise/ }).click();
	await page.getByRole("button", { name: "Copy link" }).click();
	const copied = await page.evaluate(() => navigator.clipboard.readText());
	expect(copied).toContain(`/a/${id}`);
	expect(copied).not.toContain(PRICING_PATH);
});
