// The words of the ten designs of Contact: name and idea (for the board), the device of the stop, and what stands in the section.
const each = (list, f) => list.map(f).join('\n');
const MAIL = 'andreas.jansson@peaksolutions.com', mail = (subject, text, cls = 'cta') => `<a class="${cls}" href="mailto:${MAIL}?subject=${encodeURIComponent(subject)}">${text}</a>`;
const foot = `<div class="foot"><p class="links"><a id="mail" href="mailto:${MAIL}">${MAIL}</a><a href="https://www.linkedin.com/in/andreas-jansson-1b14b6163/">LinkedIn</a><a href="https://github.com/andreas-jansson">GitHub</a></p><footer>Peak Solutions AB · Org.nr 559575-8383 · © <span id="year">2026</span> · Postiljonsvägen 31, 122 47 Enskede, Sweden</footer></div>`;

// The button of the first page: name and idea (for the board), and what stands in its place.
export const button = [
  { name: 'Solid block', idea: 'The button as it should be when nothing else is needed: solid black, sharp corners, and an arrow in a field of its own. The strongest contrast on the page.', html: `<p class="offer"><a class="solid" href="#services"><span>See how I can elevate your product</span><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17M14 6l6 6-6 6"/></svg></i></a></p>` },
  { name: 'Two ways on', idea: 'One button for the visitor who has decided, and a quiet one for the visitor who wants to see more first. The first goes straight to Contact.', html: `<p class="offer pair"><a class="main" href="#contact">Get engineering support</a><a class="second" href="#services">See what I can do</a></p>` },
  { name: 'The peak', idea: 'The logo is the arrow. It points up, as in “elevate”, and the black rises through the whole button when the pointer is on it.', html: `<p class="offer"><a class="rise" href="#services"><i><svg class="peak" viewBox="0 0 240 210" aria-hidden="true"><path d="M100.8 0H139.2L162.24 48H128.96L120 29.33L111.04 48H77.76ZM71.52 61H104.8L33.28 210H0ZM135.2 61H168.48L240 210H206.72Z"/></svg></i><span>Elevate your product</span></a></p>` },
  { name: 'Locked on', idea: 'Four corner marks, as in the sight of an instrument. They close in on the text when the pointer is on it. Almost nothing drawn, and still clearly a button.', html: `<p class="offer"><a class="lock" href="#services"><i></i><i></i><i></i><i></i><span>See what I can do for your team</span></a></p>` },
  { name: 'From the radar', idea: 'The button belongs to the jet: a leader line, as on a technical drawing, goes from the radar to the text. It stands where the radar waves were.', html: `<p class="offer call"><a href="#services">See how I can elevate your product</a></p>` },
  { name: 'Live signal', idea: 'The line under the text is a signal, with the same digital pulse as in the navigator. With the pointer on it the line is full of data.', html: `<p class="offer"><a class="signal" href="#services"><span>Strengthen your team</span><svg aria-hidden="true"><path/></svg></a></p>` },
  { name: 'From start to finish', idea: 'The whole offer on one line across the page: from the first power-on to verified software, and in the middle the way to see how it is done.', html: `<p class="offer"><a class="rail" href="#services"><span>First power-on</span><i></i><b>See how I take you there</b><i></i><span>Verified software</span></a></p>` },
  { name: 'What do you build?', idea: 'A question instead of a button. Visitors choose their field and go straight to the device that shows my work in it.', html: `<div class="offer fields"><p>What does your team build?</p><a href="#jet">Defence and aerospace</a><a href="#drone">Drones</a><a href="#radio">Telecom</a><a href="#car">Vehicles</a><a href="#speaker">Audio</a></div>` },
  { name: 'On site or remote', idea: 'The two ways to work, in one button with two halves. Each half opens Process with that way already chosen.', html: `<p class="offer halves" role="group" aria-label="Two ways to work together"><a href="#process" data-way="0">On site, in your team</a><a href="#process" data-way="1">Remote, as a package</a></p>` },
  { name: 'Fine dust', idea: 'The coloured dust of the site runs round the button and draws its frame. It gathers into one clear line when the pointer is on it. Leads to the AI page, since colour stands for AI.', html: `<p class="offer"><a class="dusty" href="#ai"><canvas aria-hidden="true"></canvas><span>See AI-native engineering at work</span></a></p>` },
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
