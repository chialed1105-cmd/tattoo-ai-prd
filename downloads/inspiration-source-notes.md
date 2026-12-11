# English inspiration resource extraction

Source: user-supplied Tattooist Android package, ai.tattoo.ink.generator, version 1.17.0 (996).
APK SHA-256: `220e082388af408624ef595ae57761a7e40ca63430a9587b3e531fe70357d04b`
Extraction date: 2026-11-11

## Coverage
57 default-locale English string resources whose keys begin with `getInspired` were extracted from resources.arsc: 24 descriptive prompts and 33 single-word prompts. The original extraction found 57 resources, but that prefix match was incorrectly treated as a Create-specific catalog. On 2026-11-12 the user reported that standalone words did not appear in their Create testing. The 33 standalone words have therefore been removed from the MVP document and import files. The remaining 24 descriptive entries are proposed MVP content, not a proven complete or currently enabled Create catalog. No translation or AI-written replacement was used. The Flowers value has its original trailing newline. The Lion key contains a black-panther prompt in the original package; its key and content have both been preserved.

This is the complete matching default-locale resource family in this APK, not a verified inventory of currently enabled backend documents. The current Firestore response, remote eligibility and remote ordering were not captured. The separate lettering catalog was not fetched. A shared naming prefix alone does not prove every entry is currently returned on the Create screen.

## Verified code path
- StabilityViewModel.fetchGetInspiredTexts delegates to S.J0.invokeSuspend, which asks the Firestore helper for the getInspired collection.
- M.f.invoke (case 8) converts returned documents to GetInspiredData and stores them in getInspiredList.
- GetInspiredData maps localizely_key and main_prompt, among other backend fields. These backend fields are evidence, not extra fields in the Tattoo AI MVP schema.
- StabilityViewModel.getInspiredTextKey advances currIndex and returns the list item's localizelyKey modulo list size.
- O.d.invoke (case 5) resolves that key through d.c.b and passes the resulting string to CreationHubViewModel.updatePromptText.
- d.c.b removes the @string/ prefix, resolves the Android string resource identifier and reads the localized string with Context.getString.
- The getInspiredCompass Chinese resource exactly matches the supplied screenshot; its English counterpart is: Clean compass with 4 main directions, fine lines, slight geometric detail

## Tattoo AI import
inspiration-en.json and inspiration-en.csv contain exactly four fields: id, content, language, sort. id is the original Android resource key; it is not a claimed Firestore document ID. language is always en. The downloads now contain only 24 descriptive prompts. sort is a Tattoo AI import order by resource key, not the competitor's live order. Initial proposed N=24; N remains computed from valid configured entries. No standalone words are included.

The site displays every imported entry. The MVP uses this English pool regardless of UI language. Existing next-item rotation and draft behavior remain unchanged.
