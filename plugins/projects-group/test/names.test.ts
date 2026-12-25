import assert from "node:assert/strict";
import { test } from "node:test";
import { projectNameOf } from "../names.ts";

test("a project takes its folder's last name", () => {
	assert.equal(projectNameOf("C:\\Users\\Computer\\Desktop\\prueba"), "prueba");
	assert.equal(projectNameOf("/home/me/code/webshop"), "webshop");
	assert.equal(projectNameOf("/home/me/code/webshop/"), "webshop");
	assert.equal(projectNameOf("C:\\Users\\Computer\\Desktop\\prueba\\"), "prueba");
	assert.equal(projectNameOf("prueba"), "prueba");
});
