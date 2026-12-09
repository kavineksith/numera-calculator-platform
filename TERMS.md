# Numera Calculator — Terms of Use & Warranty Disclaimer

**Version:** 1.1.1 · **Effective:** 2026-12-09

These terms govern your use of the Numera Calculator Platform ("Numera"),
distributed as a Linux AppImage and in source form. By installing or
running Numera you accept these terms. If you do not accept them, do not
run the software.

---

## 1. The software, "as is"

Numera is provided **"as is" and "as available"**, without warranty of any
kind, express or implied — including but not limited to the implied
warranties of **merchantability, fitness for a particular purpose,
accuracy, non-infringement, and uninterrupted operation**. The entire risk
as to the quality, correctness and performance of the software is with
you.

Numera is distributed under the **MIT License**, whose full text is in the
[`LICENSE`](./LICENSE) file and is reproduced in Settings → About →
License inside the application.

## 2. No guarantee of calculation results

Numera is a calculator. Although it is built on an arbitrary-precision
engine and is backed by an extensive test suite, **no software calculator
can be guaranteed to be free of defects, and results must not be relied
upon as the sole basis for decisions**. Transcendental functions
(sin/cos/log/exp and friends) are computed in IEEE-754 double precision
(~15–16 significant digits) and carry the inherent limitations of that
format.

**Always independently verify any result that matters** — engineering,
scientific, financial, medical, aviation, legal or safety-related
calculations in particular. Numera is **not certified for safety-critical
or regulated use** and must not be used as the primary instrument in any
such context.

## 3. Third-party software — no endorsement, no warranty

Numera bundles and uses third-party open-source components. The complete
inventory, with licenses and upstream contact links, is in
[`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) (also mirrored
in-app: Settings → About → Third-Party Software).

- Third-party components are the property of their respective projects and
  are governed by **their own licenses**, not by Numera's.
- Numera's authors **do not own, operate, endorse, guarantee or warrant**
  any third-party component, and are not affiliated with any of the
  projects named in the notices.
- **For questions, bugs, security issues or license questions about a
  third-party component, contact that project directly** through the
  website linked in its row. Numera's authors have no control over, and no
  insight into, how third-party projects work.
- To the maximum extent permitted by law, Numera's authors accept no
  liability arising from third-party components.

## 4. Your data — ownership and responsibility

Numera is local-first: all data is stored on your own machine
(`~/.local/share/numera/` and your browser's local storage), and nothing
is transmitted off the device (see [`PRIVACY.md`](./PRIVACY.md)). You own
your data, and **you are responsible for backing it up**. The delete and
export tools in Settings → Privacy & Security act on local data only.

## 5. Acceptable use

You may use, copy, modify, study, redistribute and re-license Numera
subject to the MIT License. You may not misrepresent the origin of the
software, and you may not remove or obscure copyright, attribution or
legal notices (including this document and THIRD_PARTY_NOTICES.md) when
redistributing — the MIT License requires the copyright notice travel
with the software, and honest attribution of third-party components is a
condition of several of their licenses.

## 6. Limitation of liability

To the maximum extent permitted by applicable law, in no event shall the
authors or copyright holders be liable for any claim, damages, or other
liability — including loss of data, loss of profits, business interruption
or any other commercial or non-commercial loss — arising from, out of, or
in connection with the software or its use, even if advised of the
possibility of such damage.

## 7. Export control

Numera implements **no cryptography of its own** and makes no network
connections to third parties. The bundled Node.js runtime includes TLS
libraries (OpenSSL) for general-purpose use, as published by the Node.js
project; Numera itself does not invoke them. No export-controlled
functionality is added by Numera.

## 8. Changes to these terms

These terms ship with each release and are versioned by release date.
Material changes are listed in the CHANGELOG and, where they affect
consent, re-presented in the app. The version you are reading governs the
release it shipped with.

## 9. Severability & governing framework

If any provision of these terms is held unenforceable, the remainder stays
in force. These terms do not override the mandatory consumer-protection
and statutory rights of your jurisdiction, which apply as granted to you
by law.

## 10. Not legal advice

Like the rest of Numera's documentation, this document is engineering
work, not legal counsel. For jurisdiction-specific advice consult a
qualified lawyer.
