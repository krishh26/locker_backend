import assert from "assert"
import { canvaImportCapability, parseCanvaUrl } from "./canva-url"

const design = parseCanvaUrl("https://www.canva.com/design/DAFVztcvd9z/view")
assert.equal(design.ok, true)
if (design.ok) {
    assert.equal(design.kind, "design")
    assert.equal(design.designId, "DAFVztcvd9z")
}

const edit = parseCanvaUrl("https://www.canva.com/design/DAFVztcvd9z/AbCdEfToken/edit")
assert.equal(edit.ok, true)
if (edit.ok) assert.equal(edit.designId, "DAFVztcvd9z")

const short = parseCanvaUrl("https://canva.link/abc123")
assert.equal(short.ok, true)
if (short.ok) {
    assert.equal(short.kind, "shortlink")
    assert.equal(short.shortlinkId, "abc123")
}

assert.equal(parseCanvaUrl("http://www.canva.com/design/DAFVztcvd9z/view").ok, false)
assert.equal(parseCanvaUrl("https://evil.example/design/DAFVztcvd9z/view").ok, false)
assert.equal(parseCanvaUrl("https://www.canva.com/").ok, false)
assert.equal(parseCanvaUrl("javascript:alert(1)").ok, false)
assert.equal(parseCanvaUrl("https://user:pass@www.canva.com/design/DAFVztcvd9z/view").ok, false)

const capability = canvaImportCapability()
assert.equal(capability.publicUrlGrantsAccess, false)
assert.equal(capability.directEditableImport, false)
assert.equal(capability.oauthConnected, false)
assert.equal(capability.nextStep, "export-pptx")

console.log("canva url tests passed")
