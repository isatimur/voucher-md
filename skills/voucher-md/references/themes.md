# Themes

Each theme has its own type and layout. List them with `node "ENGINE" themes`. Any theme works for any shop, in any language. Arabic pages load an Arabic face that suits the theme.

| Theme | Look | Good for |
| --- | --- | --- |
| `foil` | Bottle-green card, gold foil lettering, a Didone face, wide-set capitals, a double gold frame. Centred. | Gift shops, jewellers, restaurants, anything that should feel like a present. |
| `kraft` | Brown packing paper, espresso ink, a green rubber stamp for the value, typewriter labels, a handwritten message. | Cafés, bakeries, bookshops, markets. |
| `calm` | Mist green, water ripples, light type, a pill for the code, a rounded pebble stub. | Spas, massage, yoga, wellbeing. |
| `bright` | Sunny yellow, cobalt and coral, fat rounded type, black outlines, a tilted value sticker. | Kids' activities, climbing, clubs, parties. |
| `gallery` | White, black hairlines, one red dot, a grotesque for facts and a serif italic for the message. | Galleries, design shops, studios, anything that wants quiet. |

## Pick a theme

- The user named one: use it.
- Otherwise show a preview of three themes that suit the shop, and let the user choose:

```bash
node "ENGINE" preview voucher.json --themes kraft,calm,gallery --out previews.html
```

- A preview shows sample codes, never the real ones.
- Long messages and terms shrink to fit. If the text falls below 70% of its size, shorten it.
