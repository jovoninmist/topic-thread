# @topic-thread/protocol

Shared contract for Topic Thread adapters:

- `CARD_HEADER` / `CARD_FOOTER` — injected context markers
- node types and prefixes (`T` topic, `E` event, `F` fact, `D` decision)
- edge relations
- host scope prefixes (`dsh`, `claude`, `codex`, `hermes`) and `scopeFor()`
- `schema/topic.schema.json` — graph serialization schema

The core imports the card/type constants from here so adapters and core agree on the contract. SQLite storage is documented in the root `docs/data-model.md`.

```js
import { scopeFor, CARD_HEADER } from '@topic-thread/protocol';
```
