# Apps / Sites access scoping: backend requirement

The frontend now limits Apps, Sites, App report and App detail to what the admin explicitly assigned
in Edit User (allowedAppIds = package names, allowedSites, allowedDomains). Partner name grants nothing extra.
Admins see everything. KPI/Total are computed from the allowed rows only; direct `/apps/:id` URLs for
non-assigned apps show "Access Restricted".

**This is a UI restriction only.** Anyone can call the API directly, so the backend MUST enforce the same rules:

1. Apps list/detail/report/ledger/campaign endpoints: return only apps whose packageName is in the user's allowedAppIds (admin: all). Return 403/404 for others.
2. Sites list/revenue endpoints: return only sites in allowedSites, or hosts equal to / under an allowedDomains root.
3. Aggregates (totals, KPIs, exports/CSV) must be computed server-side from the allowed rows only.
4. Never trust scope sent by the client; derive it from the authenticated user.
5. Write endpoints (add app / add site / campaign edits) must check admin role or assignment.
