# Damping ratio calculator — Qube-Servo 3

Companion page for a laboratory on the Quanser Qube-Servo 3 rotary servo under
PD control. Enter the gains you are about to set and see what the response
should look like before you set them.

**Live site:** https://roboticst411.github.io/PrinciplesOfControl/

The experiment itself runs in `PIDDiscPositionControl.exe` on the laboratory
machines; this page is only the arithmetic that goes with it.

## What is here

```
index.html          the page
app/styles.css      design tokens and layout
app/reference.js    calculator, live worked substitution, step-response plot
.nojekyll           stops GitHub Pages running this through Jekyll
```

No build step, no dependencies, no install. `app/reference.js` is a classic
script rather than an ES module specifically so that opening `index.html`
straight off disk works — a module would be blocked by CORS under `file://`
and the page would render with every computed field empty and no error
visible. Do not convert it back.

## The model

The plant equation and the two design relationships are those given in
Sections 4.3 and 4.3.1 of the laboratory sheet, which is where the page points
students. The sheet in turn derives them from Table 2.2 of the Qube-Servo 3
user manual, page 10; that derivation is in the demonstrator copy only.

```
theta_ddot = 307 * u - 13.0 * theta_dot
```

The controller takes its derivative from the measured angle rather than from
the error, so under PD control the closed loop is

```
              307*Kp
G(s) = ---------------------------------
        s^2 + (13.0 + 307*Kd)*s + 307*Kp
```

with no numerator zero. Hence

```
wn      = sqrt(307 * Kp)
zeta    = (13.0 + 307 * Kd) / (2 * sqrt(307 * Kp))
Kd_crit = (2 * sqrt(307 * Kp) - 13.0) / 307
```

and measured overshoot tracks the zeta prediction rather than exceeding it.
The page shows both relationships worked through line by line with the gains
the student has entered, and names Section 4.3.1 of the laboratory sheet as
where they come from.
Predicted overshoot is `100 * exp(-pi*zeta / sqrt(1 - zeta^2))`, valid only
below zeta = 1. The peak demand figure is `Kp` times a 60 degree step in
radians, flagged red once it passes the amplifier's 8 V limit.

The page deliberately carries no table of worked gain pairs. Filling in the
predicted damping ratio for each row of the Part 2 table is the student's job;
the calculator does one pair at a time, which is the point.

## Publishing

Settings -> Pages -> Source *Deploy from a branch*, branch `main`, folder
`/ (root)`.

## Note on history

This repository's history was rewritten on 8 December 2026 to remove two PDFs
that should not have been hosted publicly. Any clone taken before that date
still contains them and should be deleted rather than pulled.
