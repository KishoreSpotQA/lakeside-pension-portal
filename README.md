# Lakeside Pension Plan: sample member portal

A small, fictional pension member portal for demonstrating automated accessibility tests (keyboard order, focus, contrast) in Virtuoso. It is not a real pension plan and stores nothing.

## Pages
- `personal-information.html`: Contact Information with a Change button and an edit form (dropdowns, address, phones, emails, Save, Cancel)
- `message-centre-new.html`: New Message form (Subject dropdown, Message, Attach document, Send, Cancel) and a discard dialog
- `register.html`: New member registration, a blank form (optional extra, linked from Home)
- `index.html`, `message-centre.html`, `retirement.html`, `documents.html`: supporting pages

## Defect mode
Add `?defects=all` to any page, or choose specific defects:

| Code | What breaks |
|---|---|
| `order` | Tab order differs from visual order (Postal code before City) |
| `skip` | Work phone extension can't be reached with the keyboard |
| `outline` | No focus outline on Personal email and Save |
| `focuscolour` | Light, low-contrast focus colour on Country |
| `contrast` | Low-contrast label, hint and error text |
| `trap` | Tab can't leave the Message field |
| `obscured` | A cookie banner covers Send and Cancel |
| `dropdown` | Country dropdown doesn't open with the keyboard |

Example: `personal-information.html?defects=order,outline`

The same tests should pass on the clean app and fail on the defect, naming the exact field.

## Hosting
Static HTML, CSS and JavaScript. No build step. Publish the folder with GitHub Pages (Settings > Pages > Deploy from branch > main / root).
