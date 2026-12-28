# 2-step aur user name login chalu karna

1. Firebase Console > Authentication > Sign-in method: Email/Password enable karein (Google pehle jaisa rahe).
2. Authentication > Settings me "Upgrade to Identity Platform" karein.
3. console.cloud.google.com par project msinfotech-f0035 chunein, Cloud Shell kholein aur ye chalayein:

```
curl -X PATCH "https://identitytoolkit.googleapis.com/admin/v2/projects/msinfotech-f0035/config?updateMask=mfa" \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "Content-Type: application/json" \
  -H "X-Goog-User-Project: msinfotech-f0035" \
  -d '{"mfa":{"providerConfigs":[{"state":"ENABLED","totpProviderConfig":{"adjacentIntervals":1}}]}}'
```

4. Website files upload karein. amc/login.html par "Admin login" dabayein, QR scan karein, code dalein, phir dobara login karein.
5. Login chal jaye tab firestore.rules Publish karein.

Phone kho jaye to: Firebase Console me admin user ka 2-step factor hatana padega, isliye setup key bhi sambhal kar rakhein.
