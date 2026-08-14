// Manual check of the website auditor against live sites.
import { auditWebsite } from '../src/services/analysis/websiteAudit.service';

const urls = [
  'http://www.pensaopracadafigueira.com/Pensao.php',
  'https://www.turim-hotels.com/hoteis/turim-lisboa-hotel-134',
  'https://www.olissippohotels.com/pt/Hoteis/Marques-de-Sa/O-Hotel.aspx',
];

(async () => {
  for (const url of urls) {
    const a = await auditWebsite(url);
    console.log('---');
    console.log(' ', url.slice(0, 62));
    console.log('  status  :', a.status, '|', a.responseMs + 'ms');
    console.log('  issues  :', a.issues.map((i) => i.id).join(', ') || 'none');
    console.log('  emails  :', a.emails.join(', ') || '(none found)');
    console.log('  phones  :', a.phones.join(', ') || '(none found)');
    console.log('  contact :', a.contactPage ? a.contactPage.slice(0, 66) : '(none)');
    console.log('  socials :', a.socials.slice(0, 2).join(', ').slice(0, 88) || '(none)');
  }
})();
