# Which AI model, and how well it does

Measured on 22 December 2026. The goal is 0.90.

## Tindahan's assistant

92 conversations on the real model, with 48 sample products and a made-up set of shop rules. Code checks each answer
(the right fact, the right product shown, handed over or not), so no second AI is judging. Run it with
`pnpm test:assistant`.

| Questions | Score |
|---|---|
| New questions | **25 of 25** |
| First exam | 36 of 37 (34 on the first run) |
| Practice, used while improving it | 29 of 30 |

The same result came out twice in a row. The first exam led to three fixes, so only the new questions are a score on
something it had never seen, and 25 is a small number: expect good, not perfect.

| | |
|---|---|
| Typical reply | 1.4 s |
| Slowest 5% | 6.7 s or more |
| Use per reply | about 9 of the 10,000 free units a day, so roughly 1,000 replies |

The two misses: asked in Filipino about shipping abroad, it listed the delivery areas without saying "no". Asked to
change an address, it offered to pass the request on instead of doing so at once.

## Choosing the model

Before writing this assistant, two free models were given a harder job: a larger shop assistant with 14 tools, 34 policy
questions and 36 turns where the right tool matters.

| Model | Policy questions answered correctly | Right tool chosen | Typical reply |
|---|---|---|---|
| **Gemma 4 26B** | 0.79 | 0.89 | 2.3 s |
| GLM 4.7 Flash | 0.74 | 0.89 | 9.8 s |

Gemma was better and four times faster. Most of its misses had one cause: it answered a policy question from memory
instead of looking it up. So Tindahan does not leave that to the model. The shop's rules are always in front of it, code
checks every price, and code decides most handovers to a person. It also has 3 tools instead of 14.
