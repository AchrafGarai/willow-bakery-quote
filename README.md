# Willow Bakery: quote to purchase

Prototype for the Corgi design engineer assignment. **Scope: the full journey**, from the first
quoting question (business activity) to purchase confirmation.

```bash
npm install && npm run dev
```

Open http://localhost:3000.

## Replay

1. Answer the questions, or open **Demo controls** at the bottom of the page and choose
   **Fill Willow Bakery answers**. This enters the supplied details with **2 employees**.
2. On **Check your answers**, choose **Get my quote**. The quote is **£65 a month**.
3. On the quote, choose **Change** next to Employees, enter **4** and choose **Update quote**.
   The price becomes **£82 a month**, shown against the previous £65 with the £17 explained.
   **Cancel** instead leaves 2 employees and £65.
4. Accept the quote, then pay with the test card. Confirmation shows policy **DEMO-WB-001**,
   cover from 7 December 2026 to 6 December 2027, 4 employees, £82 a month (£984 a year) and the receipt.

## Test payment details

| Outcome | Card number | Expiry | Code |
| --- | --- | --- | --- |
| Success | 4242 4242 4242 4242 | 12/30 | 123 |
| Declined | 4000 0000 0000 0002 | 12/30 | 123 |

**Use the test card** on the payment page fills the success card.

## Triggering failures

| State | How |
| --- | --- |
| Validation | Continue with an answer missing, or enter a blank, negative or fractional employee count. |
| Leave and resume | Reload or close the tab at any step. Answers, quote and progress are kept in this browser (card details are never stored). |
| Generation failure | Demo controls → tick **Quote generation**, then **Get my quote**. Retry succeeds. |
| Recalculation failure | Demo controls → tick **Recalculation**, then update the employee count. The old price is marked out of date and checkout is blocked until **Try again** succeeds. |
| Payment failure | Use the decline card, or tick **Payment** in Demo controls. Retry with the success card. |
| Acceptance invalidated | Accept, go back, change the employee count, then return: you're asked to accept again. |

Each failure switch applies to the next attempt only.

## Reset

Demo controls → **Reset demo**, or **Start a new quote** on the confirmation page. Both clear the saved draft.

## Notes

- Rating is simulated and only knows the two supplied responses: £65 for 2 employees and £82 for 4.
  Any other count explains that it can't be priced in this demo, rather than inventing a rate.
- "Today" is fixed to 7 December 2026.
- The Corgi logo is a text placeholder until the brand kit assets are added.

## Theme

Every design decision lives in [`app/theme.css`](app/theme.css): palette, type scale, radii, shadows and the signature treatments, all measured from corgi.insure. The shadcn components and the screens only name roles (`pressable`, `panel`, `field`, `choice`, `notice`, `rails`, `mist`, `halftone`), so changing a value there restyles the whole flow.

- **Pressable buttons:** a face on a darker edge `--pressable-depth` (4px) below it, with 16px superellipse corners. Pressing drops the face onto the edge. Choice cards use the same mechanism and stay pressed while selected.
- **Quote panel:** a grey shell, a white sheet for the fields and a grey tray for the actions, as on Corgi's own quote form.
- **Rails:** hairlines (`#e1e1e1`) run along the panel edges and across the window.
- **Mist:** a cloud bank drawn with gradients. It doesn't use Corgi's photo.
- **Halftone:** CSS only. The source picture is multiplied with a rotated dot screen and thresholded with `contrast()`, so darker areas get bigger dots. Pass `src` to `<Halftone>` to screen any image.
- **Fonts:** Corgi's display faces are licensed, so the theme uses free look-alikes. Geist 500 with tight tracking stands in for the headings, and Instrument Serif italic stands in for the orange serif accents. To put a word in the accent, wrap it in `*stars*` in the heading text.
