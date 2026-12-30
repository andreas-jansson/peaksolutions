// The words of the twenty designs: name and idea (for the board), the device of the stop, and what stands in the section.
const each = (list, f) => list.map(f).join('\n');
const MAIL = 'andreas.jansson@peaksolutions.com', mail = (subject, text, cls = 'cta') => `<a class="${cls}" href="mailto:${MAIL}?subject=${encodeURIComponent(subject)}">${text}</a>`;
const foot = `<div class="foot"><p class="links"><a id="mail" href="mailto:${MAIL}">${MAIL}</a><a href="https://www.linkedin.com/in/andreas-jansson-1b14b6163/">LinkedIn</a><a href="https://github.com/andreas-jansson">GitHub</a></p><footer>Peak Solutions AB · Org.nr 559575-8383 · © <span id="year">2026</span> · Postiljonsvägen 31, 122 47 Enskede, Sweden</footer></div>`;

export const process = [
  { name: 'Production line', stop: 'drone', idea: 'The same product at four stations, from drawing to flight. The whole process in one picture.', html: `
  <h2>Four steps. Each ends with something you can check.</h2>
  <ol class="cols words">
${each([['Scope', 'Hardware, constraints and acceptance criteria are agreed before any code is written.', 'Specification'], ['Build', 'Small increments that run on your hardware and can be tested one by one.', 'Source code'], ['Verify', 'Stress testing and diagnostics against the criteria we agreed.', 'Test report'], ['Handover', 'Documented code that your team can maintain and develop.', 'Documentation']], ([h, p, r]) => `    <li><button type="button">${h}</button><p>${p}</p><p class="gets"><b>${r}</b></p></li>`)}
  </ol>` },

  { name: 'Acceptance criteria', stop: 'drone', idea: 'What is agreed at the start is what gets tested at the end. Each criterion points at its part and is ticked off.', html: `
  <h2>Agreed at the start. Proven at the end.</h2>
  <p class="lede">The acceptance criteria are written before the code, and every one of them is tested on your hardware before handover.</p>
  <table class="words">
    <thead><tr><th scope="col">Criterion</th><th scope="col">What it means</th><th scope="col">Verified</th></tr></thead>
    <tbody>
${each([['Timing', 'Deadlines are met on the target hardware'], ['Load', 'Stable through stress testing'], ['Interfaces', 'Every link runs without errors'], ['Faults', 'Detected, reported and traced to a cause']], ([a, b]) => `      <tr><th scope="row">${a}</th><td>${b}</td><td><i></i></td></tr>`)}
    </tbody>
  </table>
  <ol class="rail words">${['Scope', 'Build', 'Verify', 'Handover'].map((h) => `<li><button type="button">${h}</button></li>`).join('')}</ol>` },

  { name: 'Timing diagram', stop: 'drone', idea: 'The process as signals on a logic analyser. It shows at a glance that every build is followed by a test.', html: `
  <h2>Every build is followed by a test.</h2>
  <p class="lede">You see the software running on your hardware from the first increment, not at the end of the project.</p>
  <ul class="names words">${['Scope', 'Build', 'Verify', 'Handover'].map((h) => `<li>${h}</li>`).join('')}</ul>
  <p class="now words" aria-live="off"></p>` },

  { name: 'One word', stop: 'drone', idea: 'One step fills the whole page, with the product in front of it. Very little text, very clear.', html: `
  <h2 class="small">How we work together</h2>
  <ol class="words">
${each([['Scope', 'We agree on what the product must do, and on how it will be proven.'], ['Build', 'Software grows in small increments, each one running on your hardware.'], ['Verify', 'Stress testing and diagnostics show where the limits are.'], ['Handover', 'Your team receives documented code that it can take further.']], ([h, p]) => `    <li><button type="button">${h}</button><p>${p}</p></li>`)}
  </ol>` },

  { name: 'Narrowing', stop: 'drone', idea: 'Many open questions on the left, one exact result on the right. Every step makes the uncertainty smaller.', html: `
  <h2>Every step removes uncertainty.</h2>
  <p class="lede">A project starts with open questions. The work is to close them in the right order, until one tested product is left.</p>
  <ol class="gates words">
${each([['Scope', 'What must it do, and how is that proven?'], ['Build', 'What works on the actual hardware?'], ['Verify', 'What holds at the limits?'], ['Handover', 'Nothing left open. Documented and ready for your team.']], ([h, p]) => `    <li><b>${h}</b><p>${p}</p></li>`)}
  </ol>` },

  { name: 'Two halves', stop: 'drone', idea: 'Half hardware, half software. On the left what the company brings, on the right what it gets.', html: `
  <h2>Your hardware. My software. One product.</h2>
  <div class="two words">
    <dl><dt>You bring</dt>
${each([['Scope', 'The product, its constraints and its priorities'], ['Build', 'Hardware, schematics and access to the code'], ['Verify', 'The conditions it has to withstand'], ['Handover', 'The engineers who will take it further']], ([h, p]) => `      <dd><b>${h}</b>${p}</dd>`)}
    </dl>
    <dl><dt>You get</dt>
${each([['Scope', 'A specification with acceptance criteria'], ['Build', 'Working software in small, tested increments'], ['Verify', 'Stress testing, diagnostics and a test report'], ['Handover', 'Documented code that your team can maintain']], ([h, p]) => `      <dd><b>${h}</b>${p}</dd>`)}
    </dl>
  </div>` },

  { name: 'What you keep', stop: 'drone', idea: 'The four results as real objects, one on top of the other: specification, code, test report, documentation.', html: `
  <h2>Every step leaves something you keep.</h2>
  <p class="lede">Nothing is held back until the end, and nothing depends on one person remembering how it works.</p>
  <ol class="keep words">
${each([['Specification', 'Scope', 'The hardware, the constraints and the acceptance criteria.'], ['Source code', 'Build', 'Small, reviewed increments in your repository.'], ['Test report', 'Verify', 'What was tested, how, and what the result was.'], ['Documentation', 'Handover', 'How it works, how to build it and how to develop it further.']], ([h, s, p]) => `    <li><button type="button">${h}<span>${s}</span></button><div><div><p>${p}</p></div></div></li>`)}
  </ol>` },

  { name: 'Close-up', stop: 'drone', idea: 'The camera goes from the whole product to the controller and the motor, and back. Cinematic, one sentence at a time.', html: `
  <h2 class="small">How we work together</h2>
  <ol class="shots words">
${each([['See the whole product first.', 'Scope', 'Hardware, constraints and acceptance criteria, agreed before any code is written.'], ['Then go all the way down.', 'Build', 'Drivers, timing and protocols, developed in small increments on your hardware.'], ['Find the limits before they find you.', 'Verify', 'Stress testing and diagnostics until every criterion is met.'], ['Hand over a product, not a puzzle.', 'Handover', 'Documented code that your team can maintain and develop.']], ([h, s, p]) => `    <li><span>${s}</span><h3>${h}</h3><p>${p}</p></li>`)}
  </ol>
  <ol class="rail words">${['Scope', 'Build', 'Verify', 'Handover'].map((h) => `<li><button type="button">${h}</button></li>`).join('')}</ol>` },

  { name: 'Four questions', stop: 'drone', idea: 'The process told as the questions a company asks before it hires someone, in large type.', html: `
  <h2 class="small">Four questions to ask any engineer you hire</h2>
  <ol class="asks words">
${each([['What exactly will be delivered?', 'Scope', 'We agree on the hardware, the constraints and the acceptance criteria in writing, before any code is written.'], ['When can we see it run?', 'Build', 'From the first increment. The software is developed in small steps on your hardware, and each step can be tested.'], ['How do we know that it works?', 'Verify', 'Every criterion is tested on the target, with stress testing and diagnostics. You get the results in a report.'], ['Can our team take over?', 'Handover', 'Yes. The code is documented and handed over to your engineers, who can maintain and develop it.']], ([h, s, p]) => `    <li><button type="button">${h}</button><div><div><p><b>${s}.</b> ${p}</p></div></div></li>`)}
  </ol>` },

  { name: 'Four gates', stop: 'drone', idea: 'The drone flies through four gates towards you. It only passes a gate when the step is proven.', html: `
  <h2>Nothing passes until it is proven.</h2>
  <p class="lede">Four gates between an idea and a product your team can rely on.</p>
  <ol class="gate words">
${each([['Scope', 'Criteria agreed'], ['Build', 'Runs on your hardware'], ['Verify', 'Holds under stress'], ['Handover', 'Ready for your team']], ([h, p]) => `    <li><b>${h}</b><span>${p}</span></li>`)}
  </ol>` },
];

export const contact = [
  { name: 'Familiar situations', stop: 'radio', idea: 'The company recognises its own problem, sees where it has been solved before, and writes about exactly that.', html: `
  <h2>Does this sound familiar?</h2>
  <ol class="choice cases">
${each([['radio', 'New hardware has arrived, and nobody has time to bring it up.', 'At Ericsson: bring-up and stress testing of ASICs, PCIe, CPRI and Ethernet on 5G radios.', 'Hardware bring-up'], ['board', 'The software has to move to a new SoC.', 'At Ericsson: ASIC test software ported to a new SoC, with a new I2C driver for a secondary SoC.', 'Porting to a new SoC'], ['jet', 'The platform is several versions behind.', 'At Saab: major parts of the HAL, the operating system and the C++ version upgraded on a fighter-jet radar.', 'Platform upgrade'], ['heli', 'The deadline is measured in microseconds.', 'At Saab: real-time software in C++ on VxWorks for the radar warning computer of Helikopter 14.', 'Real-time software']], ([k, h, p, s], i) => `    <li${i ? '' : ' class="on"'} data-form="${k}"><button type="button" aria-expanded="${!i}">${h}</button><div><div><p>${p}</p>${mail(s, 'Write to me about this')}</div></div></li>`)}
  </ol>
  ${foot}` },

  { name: 'The missing part', stop: 'board', idea: 'A board with an empty place in the middle. The part drops in, and everything comes to life.', html: `
  <h2>The part your team is missing.</h2>
  <p class="lede">One embedded engineer, from the first power-on to verified software. In place for as long as the product needs it.</p>
  <p class="act">${mail('Embedded engineer for our team', 'Talk to the engineer')}</p>
  ${foot}` },

  { name: 'One line', stop: 'mark', idea: 'One sentence and one address, as large as they can be. Confident and very calm.', html: `
  <h2>Put a first-class engineer on your hardware.</h2>
  <p class="huge">${mail('Enquiry', MAIL, '')}</p>
  <p class="lede">You talk directly to the engineer who writes the software and debugs the hardware.</p>
  ${foot}` },

  { name: 'Pinout', stop: 'mark', idea: 'The engineer as a component that fits the project: every pin is something that can be connected.', html: `
  <h2>Connects directly to your project.</h2>
  <p class="lede">An embedded engineer with the interfaces your product already uses.</p>
  <div class="pins words"><ul>${['C and C++', 'VxWorks', 'Embedded Linux', 'Yocto', 'U-Boot'].map((p) => `<li>${p}</li>`).join('')}</ul><ul>${['PCIe', 'CPRI', 'Ethernet', 'I2C', 'CAN'].map((p) => `<li>${p}</li>`).join('')}</ul></div>
  <p class="act">${mail('Enquiry', 'Connect me to your team')}</p>
  ${foot}` },

  { name: 'Your product next', stop: 'mark', idea: 'Everything the engineer has worked on, in one row. The last place is empty and has the company’s name on it.', html: `
  <h2>The next one is yours.</h2>
  <p class="lede">Radar, radio, flight control and audio have one thing in common: the software has to fit the hardware exactly.</p>
  <ol class="row words">
${each([['Fighter-jet radar', 'Saab'], ['Radar warning', 'Saab'], ['5G radio', 'Ericsson'], ['Flight controller', 'Lab'], ['Parking camera', 'Lab'], ['Bluetooth speaker', 'Lab']], ([h, p]) => `    <li><b>${h}</b><span>${p}</span></li>`)}
    <li class="yours"><b>Your product</b>${mail('Our product', 'Tell me about it', '')}</li>
  </ol>
  ${foot}` },

  { name: 'Before your customer does', stop: 'mark', idea: 'The later a fault is found, the more it costs. One curve makes the case for calling early.', html: `
  <h2>Find the fault before your customer does.</h2>
  <p class="lede">I test hardware and software together, while a fault is still easy to correct.</p>
  <p class="act">${mail('Hardware and software verification', 'Discuss your hardware')}</p>
  <ol class="late words">
${each([['Bring-up', 'A correction'], ['Production', 'A delay'], ['In the field', 'A recall']], ([h, p]) => `    <li><b>${h}</b><span>${p}</span></li>`)}
  </ol>
  ${foot}` },

  { name: 'Brief in one sentence', stop: 'radio', idea: 'The form is a sentence. Three choices and it is sent, and the device changes with the answer.', html: `
  <h2 class="small">Your brief, in one sentence</h2>
  <form class="brief words">
    <p>We are developing <select name="product" aria-label="Product">${[['radio', 'a radio'], ['jet', 'a radar system'], ['heli', 'an aircraft system'], ['board', 'a computer board'], ['car', 'a vehicle system'], ['drone', 'an unmanned aircraft'], ['speaker', 'an audio product']].map(([v, t]) => `<option data-form="${v}">${t}</option>`).join('')}</select> and need an engineer for <select name="need" aria-label="Need">${['hardware bring-up', 'verification', 'real-time software', 'drivers', 'embedded Linux', 'porting to a new SoC'].map((t) => `<option>${t}</option>`).join('')}</select> starting <select name="start" aria-label="Start">${['as soon as possible', 'this quarter', 'next quarter', 'later this year'].map((t) => `<option>${t}</option>`).join('')}</select>.</p>
    <button class="cta" type="submit">Send the brief</button>
  </form>
  <ol class="choice" hidden>${['radio', 'jet', 'heli', 'board', 'car', 'drone', 'speaker'].map((k) => `<li data-form="${k}"><button type="button" tabindex="-1">${k}</button></li>`).join('')}</ol>
  ${foot}` },

  { name: 'Direct line', stop: 'mark', idea: 'Two ways to an engineer: the long one through others, and the short one. The difference is visible at once.', html: `
  <h2>One engineer. No layers in between.</h2>
  <p class="lede">The person you meet first is the person who writes the software and debugs the hardware.</p>
  <ol class="ways words">${['Your team', 'Sales', 'Account manager', 'Project manager', 'Engineer'].map((t) => `<li>${t}</li>`).join('')}</ol>
  <p class="act">${mail('Enquiry', 'Talk to the engineer')}</p>
  ${foot}` },

  { name: 'Starting kernel', stop: 'board', idea: 'A boot log that has stopped. Every embedded team knows the feeling, and the button answers it.', html: `
  <pre class="words" aria-label="A boot log that stops at: Starting kernel">Loading kernel image   <b>OK</b>
Loading device tree    <b>OK</b>
Starting kernel ...
<i></i></pre>
  <h2>If this is where it stops, start here.</h2>
  <p class="lede">Boot, drivers, links and timing. I find out why the hardware does not do what the software expects.</p>
  <p class="act">${mail('Boot log', 'Send me the log')}</p>
  ${foot}` },

  { name: 'The last stretch', stop: 'mark', idea: 'A mountain with one route to the top. It ties the name Peak to the hardest part of every product.', html: `
  <h2>The last stretch is the steepest.</h2>
  <p class="lede">A prototype that works on the bench is not yet a product. Timing, load and integration remain. Bring in an engineer who has worked on them in defence and telecom.</p>
  <p class="act">${mail('Enquiry', 'Discuss your product')}</p>
  <ol class="route2 words">${['Prototype', 'Integration', 'Verification', 'Production'].map((t) => `<li>${t}</li>`).join('')}</ol>
  ${foot}` },
];
