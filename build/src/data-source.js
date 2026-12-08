"use strict";
// import { createClient } from '@supabase/supabase-js';
// import { DataSource } from 'typeorm';
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
// const supabaseUrl = process.env.SUPABASE_URL
// const supabaseKey = process.env.SUPABASE_KEY
// const supabase = createClient(supabaseUrl, supabaseKey);
// export const AppDataSource = new DataSource({
//     type: 'postgres',
//     host: process.env.POSTGRES_HOST,
//     port: parseInt(process.env.POSTGRES_PORT as string),
//     username: process.env.POSTGRES_USERNAME,
//     password: process.env.POSTGRES_PASSWORD,
//     database: process.env.POSTGRES_DATABASE,
//     synchronize: true,
//     logging: false,
//     entities: [__dirname + '/../**/*.entity.{js,ts}'],
//     migrations: [],
//     subscribers: [],
//     extra: {
//         supabase,
//     },
// });
require("dotenv/config");
const typeorm_1 = require("typeorm");
exports.AppDataSource = new typeorm_1.DataSource({
    type: 'postgres',
    host: process.env.POSTGRES_HOST,
    port: parseInt(process.env.POSTGRES_PORT, 10),
    username: process.env.POSTGRES_USERNAME,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DATABASE,
    synchronize: true,
    // dropSchema: true,
    logging: false,
    entities: [__dirname + '/../**/*.entity.ts'],
    migrations: [__dirname + '/migration/*.ts'],
    subscribers: [],
    extra: {
        ssl: {
            rejectUnauthorized: false,
        },
    },
});
//# sourceMappingURL=data-source.js.map