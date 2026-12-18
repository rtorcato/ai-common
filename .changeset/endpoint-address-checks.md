---
"@rtorcato/ai-common": patch
---

`endpoint`: close gaps in the address checks. `checkEndpoint` now refuses metadata names written with a trailing dot, and `isBlockedIp` reads every spelling of an IPv6 address, blocks text that is not an address, and blocks the EKS Pod Identity (`fd00:ec2::23`) and GCE metadata (`fd20:ce::254`) addresses.
