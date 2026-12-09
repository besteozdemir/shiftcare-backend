import express from 'express';

export const parseJsonBody = express.json({ limit: '100kb', strict: false });
