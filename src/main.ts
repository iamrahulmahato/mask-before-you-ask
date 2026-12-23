// Fonts are bundled with the app, so no request ever goes to a font CDN.
import '@fontsource/ubuntu/300.css';
import '@fontsource/ubuntu/400.css';
import '@fontsource/ubuntu/500.css';
import '@fontsource/ubuntu/700.css';
import '@fontsource/ubuntu-mono/400.css';
import '@fontsource/ubuntu-mono/700.css';
import './styles/main.css';

import { MaskController } from './controllers/MaskController';
import { RestoreController } from './controllers/RestoreController';
import { SettingsController } from './controllers/SettingsController';
import { ApiKeyDetector } from './models/detectors/ApiKeyDetector';
import { CreditCardDetector } from './models/detectors/CreditCardDetector';
import { CustomTermDetector } from './models/detectors/CustomTermDetector';
import type { Detector } from './models/detectors/Detector';
import { EmailDetector } from './models/detectors/EmailDetector';
import { IpAddressDetector } from './models/detectors/IpAddressDetector';
import { NameDetector } from './models/detectors/NameDetector';
import { PhoneDetector } from './models/detectors/PhoneDetector';
import { MaskingEngine } from './models/MaskingEngine';
import { PlaceholderVault } from './models/PlaceholderVault';
import { Restorer } from './models/Restorer';
import { SettingsModel } from './models/SettingsModel';
import { query } from './views/dom';
import { startAmbientEffects } from './views/effects/ambient';
import { MaskView } from './views/MaskView';
import { RestoreView } from './views/RestoreView';
import { SettingsView } from './views/SettingsView';
import { StarDropView } from './views/StarDropView';

// Models: all logic and data.
const settings = new SettingsModel();
const vault = new PlaceholderVault();
// Order sets priority when two matches are the same length: structured formats first,
// the user's own terms next, and name guessing last because it is the least certain.
const detectors: Detector[] = [
  new ApiKeyDetector(),
  new CreditCardDetector(),
  new EmailDetector(),
  new IpAddressDetector(),
  new PhoneDetector(),
  new CustomTermDetector(() => settings.customTerms),
  new NameDetector(),
];
const engine = new MaskingEngine(detectors, vault, settings);
const restorer = new Restorer(vault);

// Views: rendering and user input only.
const app = query(document, 'body');
const maskView = new MaskView(app);
const restoreView = new RestoreView(app);
const settingsView = new SettingsView(app);

// Controllers: the only place where views and models meet.
new MaskController(maskView, engine, settings, vault).init();
new RestoreController(restoreView, restorer, vault).init();
new SettingsController(settingsView, settings).init();

// Outside MVC on purpose: neither has a model, so there is nothing for a controller to do.
startAmbientEffects(app);
new StarDropView(app).showAfter(3500);
