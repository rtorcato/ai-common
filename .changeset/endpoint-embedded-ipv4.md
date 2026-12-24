---
"@rtorcato/ai-common": patch
---

`endpoint`: `isBlockedIp` now judges IPv4-translated, IPv4-compatible, NAT64 (`64:ff9b::/96`) and 6to4 addresses by the IPv4 address inside them, as it already did for IPv4-mapped ones, and blocks all of `64:ff9b:1::/48`. So `checkEndpoint` and `net` no longer let a blocked address through in those forms.
