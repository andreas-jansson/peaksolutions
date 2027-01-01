// The second half of the page: Process, Services, Track record, Lab and Contact.
export const second = [
  { name: 'Lights out', pic: 'services', idea: 'After the last device the page goes black, and the devices are lit from the edge. The simplest way to break the page in two.' },
  { name: 'Two halves', pic: 'lab', idea: 'Half the page is black, half is white, and they change sides at every section. What crosses the line turns from a product into its drawing.' },
  { name: 'Blueprint', pic: 'lab', idea: 'A blue drawing sheet with a frame and a title block. The devices become line drawings, the process a flow chart and the track record a revision table.' },
  { name: 'Logic analyser', pic: 'services', idea: 'No devices at all: every line is a channel with its own signal. In Contact, what you type goes out on the wire bit by bit.' },
  { name: 'Data sheet', pic: 'lab', idea: 'Grey paper, black bars and tables, like the data sheet of a component. Everything can be read at once; nothing folds away.' },
  { name: 'The window', pic: 'services', idea: 'The white world becomes a picture on a black page, and the picture changes format: a strip, a tall one, a square.' },
  { name: 'Large type', pic: 'services', idea: 'The words fill the page, and a black band marks the one that is on. In Process the black moves across the page as the work gets done.' },
  { name: 'Colour', pic: 'services', idea: 'Each section has one of the colours of the particles to itself. The colour opens like an iris from the next device.' },
  { name: 'Binder', pic: 'record', idea: 'Five sheets stand side by side, in black, grey and white. One is open; the others show their backs and can be pressed.' },
  { name: 'Close-up', pic: 'record', idea: 'Black machines in the dark, very near, and only their edges catch the light. Small words, large objects.' },
];

// The words of the ten designs of Contact: name and idea (for the board), the device of the stop, and what stands in the section.
const each = (list, f) => list.map(f).join('\n');
const MAIL = 'andreas.jansson@peaksolutions.com', mail = (subject, text, cls = 'cta') => `<a class="${cls}" href="mailto:${MAIL}?subject=${encodeURIComponent(subject)}">${text}</a>`;
const foot = `<div class="foot"><p class="links"><a id="mail" href="mailto:${MAIL}">${MAIL}</a><a href="https://www.linkedin.com/in/andreas-jansson-1b14b6163/">LinkedIn</a><a href="https://github.com/andreas-jansson">GitHub</a></p><footer>Peak Solutions AB · Org.nr 559575-8383 · © <span id="year">2026</span> · Postiljonsvägen 31, 122 47 Enskede, Sweden</footer></div>`;

// The particles: name and idea.
export const particles = [
  { name: 'Section', idea: 'A sheet of light passes through the device and draws its cross-sections, the way a scanner measures a part.' },
  { name: 'Three views', idea: 'The points draw the front and the top of the device beside it, to one scale, as on a drawing sheet. The device itself stays clean.' },
  { name: 'Wind tunnel', idea: 'Lines of smoke follow the true shape of the body, as in an aerodynamics test.' },
  { name: 'Pins', idea: 'A bed of fine threads carries the device. Each one ends exactly where the body begins.' },
  { name: 'Echo', idea: 'Lines at even distances round the silhouette, with a wave running outward through them. Nothing touches the device.' },
  { name: 'Dot shadow', idea: 'The shadow becomes an exact grid of dots, larger where it is deeper, with rings of light running through it.' },
  { name: 'Field lines', idea: 'Loops run from one end of the device to the other, as round a magnet, with light travelling along them.' },
  { name: 'One line', idea: 'A single light runs round the outline of the device with a long tail. The least there can be.' },
  { name: 'Half software', idea: 'Solid hardware in front, ordered data behind, and a seam that moves between them. One product.' },
  { name: 'Traces', idea: 'Every device leaves the trace of what it does: wing-tip vortices, rotor paths, radio waves, light trails, sound.' },
];
export const contact = [
  { name: 'Familiar situations', stop: 'radio', idea: 'The company recognises its own problem, sees where it has been solved before, and writes about exactly that.', html: `
  <h2>Does this sound familiar?</h2>
  <ol class="choice cases">
${each([['radio', 'New hardware has arrived, and nobody has time to bring it up.', 'At Ericsson: bring-up and stress testing of ASICs, PCIe, CPRI and Ethernet on 5G radios.', 'Hardware bring-up'], ['board', 'The software has to move to a new SoC.', 'At Ericsson: ASIC test software ported to a new SoC, with a new I2C driver for a secondary SoC.', 'Porting to a new SoC'], ['jet', 'The platform is several versions behind.', 'At Saab: major parts of the HAL, the operating system and the C++ version upgraded on a fighter-jet radar.', 'Platform upgrade'], ['heli', 'The deadline is measured in microseconds.', 'At Saab: real-time software in C++ on VxWorks for a radar warning computer.', 'Real-time software']], ([k, h, p, s], i) => `    <li${i ? '' : ' class="on"'} data-form="${k}"><button type="button" aria-expanded="${!i}">${h}</button><div><div><p>${p}</p>${mail(s, 'Write to me about this')}</div></div></li>`)}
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
