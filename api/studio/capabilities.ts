import type { Request, Response } from 'express';

export default function handler(_req: Request, res: Response) {
  const key = process.env.GEMINI_API_KEY;
  res.status(200).json({
    templateStudio: true,
    svgUpload: true,
    aiSvgLayeringAvailable: Boolean(key && key !== 'MY_GEMINI_API_KEY'),
  });
}
