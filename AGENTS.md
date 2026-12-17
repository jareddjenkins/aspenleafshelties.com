# Repository Instructions

- Do not assume `node`, `npm`, or `ng` are installed on the host machine.
- Prefer running Node/Angular/npm workflows through Docker for this repository.
- When package scripts or Angular commands are needed, use the Docker setup first:
  - `docker compose up frontend-dev`
  - `docker compose run --rm frontend-dev npm <script>`
  - `docker compose run --rm frontend-dev npx ng <command>`
- Avoid asking the user to install npm locally unless they explicitly want to change that workflow.

## Agent contributions

- Work on a branch, test with local fixtures and open a pull request. Leave approval, merge and production releases to the owner.
- Do not trigger or rerun deployments, request cloud credentials, connect a production account, or change secrets, IAM, repository permissions or protection rules. Describe any required owner action in the pull request.
- Keep production credentials out of local tests and pull request checks. Never submit a live inquiry as a test.

# Aspenleaf Shelties

## Site purpose

Help families get to know Aspenleaf, understand what living with a Sheltie involves, and decide whether to start a conversation about a good match. Write in a warm, personal voice. Present the dogs as individuals. Avoid sales pressure, urgency, and language that implies a family can claim a dog online.

## Framework and maintainability

- Before editing, read the affected page, the shared components and styles it uses, and a similar page. Identify where the behavior belongs and which other pages could change.
- Follow the project's established framework conventions. Angular Material is optional for layout. Use semantic HTML and CSS Grid or Flexbox for ordinary page structure. Keep existing controls that handle interaction, accessibility, or validation well.
- Treat a change of UI library as a separate architecture decision. Explain the concrete problem, what the current tools cannot reasonably do, and how the old approach will be retired. Avoid adding a second system for the same job.
- Keep each change focused. Preserve unrelated behavior, public URLs, and form handling. Leave unrelated refactors and formatting changes out of the diff.
- Fix the rule or component that owns a problem. If mobile text has two insets, remove the extra inset at its source. Avoid page-specific negative margins, `!important`, and selectors that depend on a library's internal markup.
- Give shared layout rules one home. Define container widths, gutters, spacing, and breakpoints in the existing shared styles or theme. Keep genuinely page-specific styling local.
- Extract a shared component when multiple views need the same behavior and should change together. Keep simple one-off markup local. Avoid speculative configuration, wrapper components that add no behavior, and chains of flags for individual pages.
- Prefer one responsive template. Use CSS for changes in layout and avoid duplicating content, business logic, or event handlers for mobile and desktop.
- Remove code, styles, and imports made obsolete by the change. Check other consumers before deleting shared code.

## Navigation and inquiries

- Keep the same primary navigation labels and order on desktop and mobile. Use “Available” consistently in the header, mobile menu, and footer because Aspenleaf also places adults.
- On Home, lead with “View available Shelties” and offer “Puppy Process” for families who want to learn more.
- Make “Start questionnaire” the primary action for placement inquiries. Link directly to `/questionnaire` wherever the copy invites a family to inquire, including relevant FAQ answers. Avoid routing “Start an inquiry” to Contact.
- On Available, offer one shared invitation after the profiles, with a brief explanation of how the questionnaire helps Aspenleaf match dogs with families. Keep a link to Puppy Process available when a category is empty.
- Keep Contact in the footer and link to it for general questions or form trouble. Leave it out of the primary navigation. On Contact, direct placement inquiries to the questionnaire before listing other contact methods. Avoid prominent call buttons or phone numbers alongside the questionnaire action.
- Keep phone and email links usable for visitors who need help. Do not require a completed questionnaire to access them.

## Profiles and page structure

- Do not add availability counts, stock badges, scarcity messages, or per-dog purchase, reservation, or inquiry buttons. Keep factual availability and placement terms easy to find.
- Use open sections for narrative content. Group related copy with headings, proximity, and whitespace. Use a subtle divider when adjacent sections need a clearer boundary.
- Keep each dog's photo, name, description, and details together. Use the same profile layout and centered content width on Available and Our Shelties.
- Use a visible card only when its boundary helps visitors distinguish independent items or recognize a distinct action. Avoid nested cards, default shadows, and separate panels for every paragraph or FAQ answer.

## Responsive layout

- On phones, give ordinary text one horizontal inset per side. Start with a shared 16px page gutter. Remove extra horizontal padding from nested sections, cards, and tabs that contain prose. At 390px wide, ordinary paragraphs should have about 358px of usable width.
- Preserve comfortable padding inside buttons, form fields, and other touch controls. Let photos use the full content width. Stack related content in reading order.
- On desktop, use the existing centered 1200px container and keep long prose around 60–70 characters per line. Keep headings and paragraphs together when a neighboring photo is taller.

## Review before shipping

- Review the full diff for accidental changes, duplicated rules, dead code, and unnecessary dependencies. Check other pages that use any modified shared component or style.
- Run the project's documented build and relevant lint, type, and test checks. Add or update focused tests when behavior changes. Report what ran, what failed, and what remains unverified.
- Check affected views at 320px, 390px, 768px, and 1440px. Verify text alignment, wrapping, photo crops, keyboard focus, and touch targets. Check that all availability categories are visible without horizontal scrolling.
- Follow the inquiry path from Home, Available, Puppy Process, and FAQ. Confirm that placement links reach the questionnaire and that visitors who need help can still find Contact. Check both populated and empty availability views.
