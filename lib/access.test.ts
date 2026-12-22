import assert from "node:assert/strict";
import test from "node:test";
import { canInvite, canManage, canModerate, canReach, homeBranch, isStaff, kindsOf, needsBranch, type Role, type Viewer } from "./access.ts";
import { KINDS } from "./content.ts";

const as = (role: Role, branchId: string | null = null, extra: Partial<Viewer> = {}): Viewer => ({
  id: `${role}-${branchId}`,
  role,
  branchId,
  canInvite: true,
  ...extra,
});
const superAdmin = as("SUPER_ADMIN");
const president = as("BRANCH_PRESIDENT", "cse");
const manager = as("CONTENT_MANAGER", "cse");
const globalManager = as("CONTENT_MANAGER");
const student = as("STUDENT", "cse");

test("staff reach only their own branch, and only global managers reach global content", () => {
  const reach = (viewer: Viewer) => ["cse", "ece", null].map((branch) => canReach(viewer, branch));
  assert.deepEqual(reach(superAdmin), [true, true, true]);
  assert.deepEqual(reach(president), [true, false, false]);
  assert.deepEqual(reach(manager), [true, false, false]);
  assert.deepEqual(reach(globalManager), [false, false, true]);
  assert.deepEqual(reach(student), [false, false, false]);
});

test("a president without a branch reaches nothing", () => {
  const lost = as("BRANCH_PRESIDENT");
  assert.equal(canReach(lost, null), false);
  assert.notEqual(homeBranch(lost), null);
  assert.equal(canManage(lost, as("CONTENT_MANAGER")), false);
});

test("content managers keep to articles and updates, students get nothing", () => {
  assert.deepEqual(kindsOf(superAdmin), KINDS);
  assert.deepEqual(kindsOf(president), KINDS);
  assert.deepEqual(kindsOf(manager), ["articles", "updates"]);
  assert.deepEqual(kindsOf(student), []);
  assert.deepEqual([superAdmin, president, manager, student].map(isStaff), [true, true, true, false]);
});

test("presidents manage the students and content managers of their own branch", () => {
  const people = [as("STUDENT", "cse"), as("CONTENT_MANAGER", "cse"), as("STUDENT", "ece"), as("CONTENT_MANAGER", "ece"), globalManager, superAdmin].map(
    (person, i) => ({ ...person, id: `person-${i}` }),
  );
  assert.deepEqual(people.map((person) => canManage(president, person)), [true, true, false, false, false, false]);
  assert.deepEqual(people.map((person) => canManage({ ...president, canInvite: false }, person)), [true, false, false, false, false, false]);
  assert.equal(canManage(president, as("BRANCH_PRESIDENT", "cse", { id: "other-president" })), false);
  assert.ok(people.every((person) => canManage(superAdmin, person)));
  assert.ok(people.every((person) => !canManage(manager, person) && !canManage(student, person)));
});

test("nobody manages their own account", () => {
  for (const viewer of [superAdmin, president, manager, student]) assert.equal(canManage(viewer, viewer), false);
});

test("presidents invite only content managers for their own branch", () => {
  assert.equal(canInvite(president, "CONTENT_MANAGER", "cse"), true);
  assert.equal(canInvite({ ...president, canInvite: false }, "CONTENT_MANAGER", "cse"), false);
  for (const [role, branch] of [["CONTENT_MANAGER", "ece"], ["CONTENT_MANAGER", null], ["BRANCH_PRESIDENT", "cse"], ["SUPER_ADMIN", null]] as const)
    assert.equal(canInvite(president, role, branch), false, `${role} ${branch}`);
  assert.equal(canInvite(superAdmin, "BRANCH_PRESIDENT", "ece"), true);
  assert.equal(canInvite(manager, "CONTENT_MANAGER", "cse"), false);
  assert.equal(canInvite(student, "CONTENT_MANAGER", "cse"), false);
});

test("a post is moderated by the author's branch and by the branch it was posted under", () => {
  const eceHost = { branchId: "ece" };
  assert.equal(canModerate(president, "cse", eceHost), true);
  assert.equal(canModerate(as("BRANCH_PRESIDENT", "ece"), "cse", eceHost), true);
  assert.equal(canModerate(as("BRANCH_PRESIDENT", "mech"), "cse", eceHost), false);
  assert.equal(canModerate(globalManager, "cse", { branchId: null }), true);
  assert.equal(canModerate(globalManager, "cse", null), false);
  assert.equal(canModerate(student, "cse", { branchId: "cse" }), false);
});

test("presidents and students always need a branch", () => {
  assert.deepEqual((["SUPER_ADMIN", "BRANCH_PRESIDENT", "CONTENT_MANAGER", "STUDENT"] as const).map(needsBranch), [false, true, false, true]);
});
