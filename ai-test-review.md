# Reviewing tests the AI wrote

From episode 4. Use it every time an AI writes tests for you, before you run them.

## Before you run them

1. **Whose data does it touch?** Look for fixed IDs and IDs that may already exist. A test that deletes order 2 deletes somebody's order 2.
2. **Does it clean up everything it creates?** Every request that creates something must go through the test data function and the fixture.
3. **Is every expected status code on the card?** If the card doesn't promise it, the test shouldn't expect it.
4. **Does each test really check something?** "Status is 200" alone is a weak test. Check the body too.
5. **Does it reuse what you have?** Your helpers, your file layout, your style. Fix what's wrong, not what's just different.
6. **What's missing?** The AI covers the obvious cases. Add the ones only a tester would think of.

## When a test fails

1. **Is the expectation on the card?** If not, the test is wrong.
2. **Is the test data right?** Wrong IDs, missing fields, data another test changed.
3. **Does it fail the same way by hand?** Send the same request with curl. If it does, it's the API: write it in `bugs.md` and mark the test with `test.fail`.
