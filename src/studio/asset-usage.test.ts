import assert from "assert"
import { documentUsesAsset } from "./asset-usage"

const url = "https://cdn.example.com/LockerStudio/library/4/photo.png"
const key = "LockerStudio/library/4/photo.png"

assert.equal(documentUsesAsset({ pages: [{ elements: [{ type: "image", src: url }] }] }, url), true)
assert.equal(documentUsesAsset({ pages: [{ backgroundImage: url, elements: [] }] }, url), true)
assert.equal(documentUsesAsset({ pages: [{ elements: [{ type: "text", text: "Hello" }] }] }, url), false)
assert.equal(documentUsesAsset({ pages: [{ elements: [{ type: "image", src: `https://cdn.example.com/${key}` }] }] }, url, key), true)
console.log("asset usage checks passed")
