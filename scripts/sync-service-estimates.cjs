const fs = require('node:fs');
// The existing landing-page form is the single markup source; no new fields or handler.
const source = fs.readFileSync('odor-removal-houston.html', 'utf8');
const form = source.match(/<form class="estimate-form" id="estimate"[\s\S]*?<\/form>/)[0];
const pages = {
 'pet-odor-removal-houston.html': ['Pet odor', 'Get a free pet odor estimate.', 'Tell us about the affected rooms, materials, previous cleaning, and your preferred timing.'],
 'smoke-odor-removal-houston.html': ['Smoke odor', 'Get a free smoke odor estimate.', 'Share the smoke source, affected rooms or vehicle, prior cleaning, and your timing.'],
 'cooking-odor-removal-houston.html': ['Cooking odor', 'Get a free cooking odor estimate.', 'Tell us about the cooking smell, affected rooms, source cleaning, and timing.'],
 'vehicle-odor-removal-houston.html': ['Vehicle odor', 'Get a free vehicle odor estimate.', 'Share the vehicle type, odor source, affected interior areas, and your location.'],
 'real-estate-odor-removal-houston.html': ['Real estate / rental odor', 'Plan your property’s fresh start.', 'Agents, landlords, property managers, investors, and homeowners: share the odor, affected rooms, access arrangements, and listing or turnover deadline.']
};
for (const [file, [service, heading, intro]] of Object.entries(pages)) {
 let html = fs.readFileSync(file, 'utf8');
 const block = `<!-- shared-estimate:start -->\n<section class="service-estimate" aria-labelledby="service-estimate-title" data-estimate-service="${service}"><div class="container split"><div><p class="eyebrow">Free estimate · Houston &amp; surrounding service areas</p><h2 id="service-estimate-title">${heading}</h2><p>${intro}</p><p>We review the source and preparation before recommending treatment. No appointment is booked automatically.</p><p><a href="tel:+17134444742">Call Now: (713) 444-4742</a> · <a href="/service-area">Check our service area</a></p></div><div class="form-wrap">${form}</div></div></section>\n<!-- shared-estimate:end -->`;
 if (html.includes('<!-- shared-estimate:start -->')) html = html.replace(/<!-- shared-estimate:start -->[\s\S]*?<!-- shared-estimate:end -->/, block);
 else html = html.replace('</section>', '</section>\n'+block);
 // Header retains the separate estimate landing URL; service content scrolls locally.
 html = html.replace(/(<main>[\s\S]*?<\/main>)/, main => main.replace(/href="\/odor-removal-houston"/g, 'href="#estimate"').replace(/>Free Estimate<\/a>/g, '>Get Free Estimate</a>'));
 fs.writeFileSync(file, html);
}
console.log('Reused unchanged landing form on five service pages.');
