# Bugs found in the Swagger Petstore (petstore3.swagger.io, API version 1.0.27)

The public Petstore is a demo server, so nobody is expected to fix these. In a real project, each one is a bug report.

## Bug 1: a pet without a name is accepted

- **Swagger file says:** POST /pet, `name` is **required**. Errors: 400 "Invalid input", 422 "Validation exception".
- **Steps:** POST /pet with `{"id": <new id>, "photoUrls": ["https://example.com/rex.jpg"]}` (no `name`).
- **Expected:** 400 or 422.
- **Actual:** 200, and the pet is saved without a name.
- **Test:** `api-tests/pet.spec.ts` › "a pet without a name is rejected" (marked as a known bug with `test.fail`).

## Bug 2: a status outside the allowed list is accepted

- **Swagger file says:** POST /pet, `status` must be one of `available`, `pending`, `sold`.
- **Steps:** POST /pet with a valid pet and `"status": "flying"`.
- **Expected:** 400 or 422.
- **Actual:** 200, and the pet is saved with status "flying".
- **Test:** `api-tests/pet.spec.ts` › "a status outside the allowed list is rejected" (marked as a known bug with `test.fail`).

## Bug 3: one order without a status breaks the inventory for everyone

- **Swagger file says:** POST /store/order, `status` is **optional**. GET /store/inventory answers 200.
- **Steps:** POST /store/order with `{"id": <new id>, "petId": 1, "quantity": 1}` (no `status`). Then GET /store/inventory.
- **Expected:** 200 and the inventory.
- **Actual:** 500 "There was an error processing your request", for every user, until that order is deleted.
- **Test:** `api-tests/store.spec.ts` › "an order without a status doesn't break the inventory" (marked as a known bug with `test.fail`).
- **Note:** while this test runs, the shared inventory is broken for about a second. The fixture deletes the order right after.

## Bug 4: deleting an order that doesn't exist gives 200

- **Swagger file says:** DELETE /store/order/{orderId}, Response 404 "Order not found".
- **Steps:** DELETE /store/order/<an ID that doesn't exist>, e.g. the same order twice.
- **Expected:** 404.
- **Actual:** 200, with an empty body.
- **Test:** `api-tests/store.spec.ts` › "deleting an order that doesn't exist gives 404" (marked as a known bug with `test.fail`).

## Bug 5: an order status outside the allowed list is accepted

- **Swagger file says:** POST /store/order, `status` must be one of `placed`, `approved`, `delivered`.
- **Steps:** POST /store/order with a valid order and `"status": "shipped"`.
- **Expected:** 400 or 422.
- **Actual:** 200, and the order is saved with status "shipped". It even shows up in the inventory as "shipped".
- **Test:** `api-tests/store.spec.ts` › "a status outside the allowed list is rejected" (marked as a known bug with `test.fail`).

## Bug 6: updating status with POST /pet/{petId} fails when name is missing

- **Swagger file says:** POST /pet/{petId}, `name` and `status` are optional parameters.
- **Steps:** POST /pet/{petId}?status=sold.
- **Expected:** 200, only the status should be updated.
- **Actual:** 400 "No Name provided".
- **Test:** `api-tests/pet-more.spec.ts` › "update pet with form data - status only" (marked as a known bug with `test.fail`).

## Bug 7: POST /pet/{petId} with name parameter wipes out status

- **Swagger file says:** POST /pet/{petId}, `name` and `status` are optional parameters.
- **Steps:** POST /pet/{petId}?name=NewName.
- **Expected:** 200, only the name should be updated, status should remain unchanged.
- **Actual:** 200, the name is updated, but the status is gone: the pet no longer has a status at all.
- **Test:** `api-tests/pet-more.spec.ts` › "update pet with form data - name only" (marked as a known bug with `test.fail`).

## Bug 8: POST /pet/{petId}/uploadImage returns the pet object, not a status code/type/message

- **Swagger file says:** POST /pet/{petId}/uploadImage, returns a 200 response with `code`, `type`, and `message`.
- **Steps:** POST /pet/{petId}/uploadImage with a file.
- **Expected:** 200 with JSON body `{"code": 200, "type": "...", "message": "..."}`.
- **Actual:** 200, with the entire Pet object as the response body.
- **Test:** `api-tests/pet-more.spec.ts` › "upload image - success" (marked as a known bug with `test.fail`).

## Bug 9: two tags separated by a comma find nothing

- **Swagger file says:** GET /pet/findByTags, "Multiple tags can be provided with comma separated strings."
- **Steps:** add a pet with tag `tag1` and a pet with tag `tag2`. GET /pet/findByTags?tags=tag1,tag2.
- **Expected:** 200, and both pets in the list.
- **Actual:** 200 and an empty list `[]`. Repeating the parameter (`tags=tag1&tags=tag2`) does find them.
- **Test:** `api-tests/pet-more.spec.ts` › "find by tags - two tags, separated by a comma" (marked as a known bug with `test.fail`).

## Also seen while exploring (no tests yet)

- POST /pet without `photoUrls` (also required) → 200.
- POST /pet with an empty body `{}` → 500 "There was an error processing your request".
- POST /pet without `id` (optional in the Swagger file) → 500.
- POST /store/order without `id` → 200, and the order is saved as order 0.
- DELETE /store/order with an ID above 1000 → 200. The Swagger file says IDs above 1000 "will generate API errors".
- POST /pet/{petId}/uploadImage with a file also adds a path on the server (like `/tmp/inflector….tmp`) to the pet's `photoUrls`.
- GET /store/inventory returns the order quantities by order status (placed, approved, delivered). The Swagger file calls it "pet inventories by status".
