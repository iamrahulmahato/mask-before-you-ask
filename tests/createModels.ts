import { ApiKeyDetector } from '../src/models/detectors/ApiKeyDetector';
import { CreditCardDetector } from '../src/models/detectors/CreditCardDetector';
import { CustomTermDetector } from '../src/models/detectors/CustomTermDetector';
import { EmailDetector } from '../src/models/detectors/EmailDetector';
import { IpAddressDetector } from '../src/models/detectors/IpAddressDetector';
import { NameDetector } from '../src/models/detectors/NameDetector';
import { PhoneDetector } from '../src/models/detectors/PhoneDetector';
import { MaskingEngine } from '../src/models/MaskingEngine';
import { PlaceholderVault } from '../src/models/PlaceholderVault';
import { Restorer } from '../src/models/Restorer';
import { SettingsModel } from '../src/models/SettingsModel';

/** The same model wiring as main.ts, without any views. */
export function createModels() {
  const settings = new SettingsModel();
  const vault = new PlaceholderVault();
  const detectors = [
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
  return { settings, vault, engine, restorer };
}
