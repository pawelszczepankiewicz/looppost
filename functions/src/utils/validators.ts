import { z } from 'zod';

export const campaignSchema = z.object({
  name: z.string().min(1).max(100),
  goal: z.string().min(10).max(500),
  targetAudience: z.string().min(2).max(300),
  tone: z.enum(['professional', 'casual', 'witty', 'authoritative', 'friendly', 'edgy']),
  topics: z.array(z.string().max(50)).min(1).max(10),
  callToAction: z.string().min(5).max(200),
  linkUrl: z.string().url().optional().or(z.literal('')),
  platforms: z.array(z.enum(['facebook', 'twitter', 'linkedin'])).min(1),
  socialAccountIds: z.array(z.string()).min(1),
  postsPerDay: z.number().int().min(1).max(10),
  preferredTimes: z.array(z.string().regex(/^\d{2}:\d{2}$/)).min(1).max(6),
  timezone: z.string(),
  autoApprove: z.boolean().optional().default(false),
  variantsPerIteration: z.number().int().min(1).max(10),
  language: z.string().min(2).max(50).default('English'),
  imageDirection: z.string().max(500).optional().default(''),
  knowledgeBaseUrls: z.array(z.string().url()).max(5).optional().default([]),
  includeHashtags: z.boolean().optional().default(false),
  allowTextInImage: z.boolean().optional().default(false),
  imagePlatforms: z.array(z.enum(['facebook', 'twitter', 'linkedin'])).optional().default([]),
  recycleTopPosts: z.boolean().optional().default(false),
  recycleCooldownDays: z.number().int().min(1).max(365).optional().default(30),
});

export type CampaignInput = z.infer<typeof campaignSchema>;

export const campaignUpdateSchema = z.object({
  goal: z.string().min(10).max(500),
  targetAudience: z.string().min(2).max(300),
  tone: z.enum(['professional', 'casual', 'witty', 'authoritative', 'friendly', 'edgy']),
  topics: z.array(z.string().max(50)).min(1).max(10),
  callToAction: z.string().min(5).max(200),
  linkUrl: z.string().url().optional().or(z.literal('')),
  postsPerDay: z.number().int().min(1).max(10),
  autoApprove: z.boolean(),
  variantsPerIteration: z.number().int().min(1).max(10),
  language: z.string().min(2).max(50),
  imageDirection: z.string().max(500),
  knowledgeBaseUrls: z.array(z.string().url()).max(5),
  includeHashtags: z.boolean(),
  allowTextInImage: z.boolean(),
  imagePlatforms: z.array(z.enum(['facebook', 'twitter', 'linkedin'])),
  recycleTopPosts: z.boolean(),
  recycleCooldownDays: z.number().int().min(1).max(365),
}).partial();

export type CampaignUpdate = z.infer<typeof campaignUpdateSchema>;
