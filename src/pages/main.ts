import { mountResources } from './resources';
import { register, visit } from '../navigation';
import { enhanceGarden } from './garden';
import { mountMotion } from './motion';
import { mountVillage } from './village';

register(false, (signal) => {
  mountMotion(signal);
  enhanceGarden(signal);
  mountResources(signal);
  mountVillage(visit, signal);
});
