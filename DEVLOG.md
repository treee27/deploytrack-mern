# Code0 Development Log

## 1. Mongoose models (User, Service, Deployment)
**Task:** Generate Mongoose schemas with validation for the three core entities.
**How Code0 helped:** Generated the models with required fields, enums for
status/environment, unique email, timestamps, and ObjectId refs between
Deployment, Service and User.
**What I independently verified:** Reviewed each schema by hand. Asked Code0 to
audit its own output against a checklist (required/enum, password hiding, refs).
Confirmed enums and refs were correct, but found that `password` was missing
`select: false`, so hashes would be returned by default in queries.
**Outcome:** Fixed it myself by adding `select: false` and a minlength rule.
Login will use `.select('+password')`. Models committed.