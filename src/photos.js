// Фотографии с Unsplash (лицензия Unsplash: бесплатное использование, в т.ч. коммерческое).
// Импорт через Vite: в обычной сборке — отдельные файлы, в single-сборке — встраиваются в HTML.
import facade from './photos/facade.jpg';
import court from './photos/court.jpg';
import building from './photos/building.jpg';
import evening from './photos/evening.jpg';
import living from './photos/living.jpg';
import kitchen from './photos/kitchen.jpg';
import dining from './photos/dining.jpg';
import bedroom from './photos/bedroom.jpg';
import bedroom2 from './photos/bedroom2.jpg';
import bath from './photos/bath.jpg';

export const PHOTOS = { facade, court, building, evening, living, kitchen, dining, bedroom, bedroom2, bath };

// источники (images.unsplash.com/photo-…)
export const PHOTO_SOURCES = {
  facade: '1545324418-cc1a3fa10c00',
  court: '1574362848149-11496d93a7c7',
  building: '1515263487990-61b07816b324',
  evening: '1600585154526-990dced4db0d',
  living: '1600210492486-724fe5c67fb0',
  kitchen: '1484154218962-a197022b5858',
  dining: '1617806118233-18e1de247200',
  bedroom: '1595526114035-0d45ed16cfbf',
  bedroom2: '1540518614846-7eded433c457',
  bath: '1584622650111-993a426fbf0a',
};
