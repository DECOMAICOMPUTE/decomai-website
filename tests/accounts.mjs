// End-to-end account test (DEC-041) against a review build with accounts on:
// BETTER_AUTH_SECRET set, AUTH_EMAIL_PREVIEW=1 and admin@review.test in ADMIN_EMAILS.
// Usage: npm run build && npm start, then: BASE_URL=http://localhost:3001 node tests/accounts.mjs
import { chromium } from "playwright-core";

const base = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const failures = [];
const check = (ok, message) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${message}`);
  if (!ok) failures.push(message);
};
const stamp = Date.now().toString(36);
// ACCOUNT_APPROVAL=required on the server means new accounts wait for an admin.
const approval = process.env.ACCOUNT_APPROVAL === "required";
const customer = { name: "Test Customer", email: `customer-${stamp}@review.test`, company: "Acme Labs", password: "a long test password 1" };
const admin = { name: "Review Admin", email: "admin@review.test", company: "DECOM AI", password: "admin review password 1" };

// The emailed link points at BETTER_AUTH_URL; follow it on this server instead.
const local = (href) => {
  const url = new URL(href);
  return base + url.pathname + url.search;
};

// Waits for a locator to appear; false if it does not within 5 seconds.
const appears = (locator) =>
  locator
    .first()
    .waitFor({ timeout: 5000 })
    .then(() => true)
    .catch(() => false);

const browser = await chromium.launch({ channel: "chrome", headless: true });

async function signUp(page, person) {
  await page.goto(base + "/signup", { waitUntil: "networkidle" });
  await page.getByLabel("Full name").fill(person.name);
  await page.getByLabel("Work email").fill(person.email);
  await page.getByRole("textbox", { name: "Company" }).fill(person.company);
  await page.getByLabel("Password", { exact: true }).fill(person.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL(/\/verify-email/);
  const link = await page.getByRole("link", { name: "Open the confirmation link" }).getAttribute("href");
  await page.goto(local(link), { waitUntil: "networkidle" });
}

async function logIn(page, person, password = person.password) {
  await page.goto(base + "/login", { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill(person.email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));

// Guarded pages send visitors to log in.
await page.goto(base + "/account", { waitUntil: "networkidle" });
check(page.url().includes("/login?next=%2Faccount") || page.url().includes("/login?next=/account"), "account page asks visitors to log in");

// Sign up, confirm email, land in the account.
await signUp(page, customer);
await page.waitForURL(/\/account/);
const firstStatus = approval ? "In review" : "Active";
check(await appears(page.getByText(firstStatus, { exact: true })), `new account lands on its page, ${firstStatus.toLowerCase()}`);
check(await page.getByText(/We need them before we can provide a machine/).isVisible(), "account page lists missing details");

// Bad details are refused with a clear message.
await page.getByLabel("Phone").fill("12");
await page.getByLabel("Billing address").fill("1 Test Road, Bengaluru 560001");
await page.getByLabel("What will you use the GPUs for?").selectOption("inference");
await page.getByRole("button", { name: "Save details" }).click();
check(await appears(page.getByText(/Enter a phone number/)), "invalid phone is refused");
await page.getByLabel("Phone").fill("+91 98765 43210");
await page.getByLabel("GSTIN (optional)").fill("29ABCDE1234F1Z5");
await page.getByRole("button", { name: "Save details" }).click();
await page.getByText("Saved.").waitFor({ timeout: 5000 });
await page.reload({ waitUntil: "networkidle" });
check(!(await page.getByText(/We need them before we can provide a machine/).isVisible()), "saved details complete the profile");

// Log out, then wrong and right passwords.
await page.getByRole("button", { name: "Log out" }).click();
await page.waitForURL(base + "/");
await logIn(page, customer, "not the password at all");
const refused = await appears(page.getByText(/do not match an account/));
check(refused, `wrong password is refused ${refused ? "" : await page.locator("[role=alert]").first().textContent()}`);
await logIn(page, customer);
await page.waitForURL(/\/account/);
check(true, "right password logs in");
await page.getByRole("button", { name: "Log out" }).click();
await page.waitForURL(base + "/");

// Forgot password.
await page.goto(base + "/forgot-password", { waitUntil: "networkidle" });
await page.getByLabel("Email").fill(customer.email);
await page.getByRole("button", { name: "Send reset link" }).click();
await page.waitForURL(/sent=/);
const reset = await page.getByRole("link", { name: "Open the reset link" }).getAttribute("href");
await page.goto(local(reset), { waitUntil: "networkidle" });
check(page.url().includes("/reset-password?token="), "reset link opens the new-password page");
const newPassword = "a different long password 2";
await page.getByLabel("New password").fill(newPassword);
await page.getByLabel("Type it again").fill(newPassword);
await page.getByRole("button", { name: "Save new password" }).click();
await page.waitForURL(/\/login\?reset=1/);
await logIn(page, customer, newPassword);
await page.waitForURL(/\/account/);
check(true, "new password logs in");

// A customer cannot open the admin page.
const adminAsCustomer = await page.goto(base + "/admin");
check(adminAsCustomer?.status() === 404, "customers cannot open the admin page");
await context.close();

// Admin approves the customer.
const adminContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const adminPage = await adminContext.newPage();
await logIn(adminPage, admin);
await adminPage.waitForTimeout(1500);
if (!adminPage.url().includes("/account")) await signUp(adminPage, admin);
await adminPage.goto(base + "/admin", { waitUntil: "networkidle" });
const row = adminPage.getByRole("row").filter({ hasText: customer.email });
check(await row.isVisible(), "admin sees the new account");
if (approval) {
  await row.getByRole("button", { name: "Approve" }).click();
  await adminPage.waitForTimeout(1500);
  check((await row.textContent()).includes("Active"), "admin can approve it");
} else {
  check((await row.textContent()).includes("Active") && (await row.getByRole("button").count()) === 0, "account is active without approval");
}
await adminContext.close();

// The customer sees the approval.
const after = await browser.newContext();
const afterPage = await after.newPage();
await logIn(afterPage, customer, newPassword);
await afterPage.waitForURL(/\/account/);
check(await appears(afterPage.getByText("Active", { exact: true })), "customer sees an active account");
await after.close();

check(errors.length === 0, `no page errors ${errors[0] ?? ""}`);
await browser.close();
if (failures.length) {
  console.error(`\n${failures.length} failed`);
  process.exit(1);
}
console.log("\nAll passed");
