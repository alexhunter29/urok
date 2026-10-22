import {env} from 'cloudflare:workers';
export function database(){if(!env.DB)throw new Error('База данных временно недоступна');return env.DB}
export function avatarBucket(){if(!env.BUCKET)throw new Error('Хранилище фотографий временно недоступно');return env.BUCKET}
