'use server';

/**
 * @fileOverview An AI agent for reviewing potential medication interactions.
 *
 * - medicationInteractionReview - A function that reviews potential medication interactions.
 * - MedicationInteractionReviewInput - The input type for the medicationInteractionReview function.
 * - MedicationInteractionReviewOutput - The return type for the medicationInteractionReview function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const MedicationInteractionReviewInputSchema = z.object({
  medicationList: z
    .string()
    .describe('A comma separated list of medications to review for interactions.'),
});
export type MedicationInteractionReviewInput = z.infer<typeof MedicationInteractionReviewInputSchema>;

const MedicationInteractionReviewOutputSchema = z.object({
  reviewResult: z.string().describe('The review result of potential medication interactions.'),
});
export type MedicationInteractionReviewOutput = z.infer<typeof MedicationInteractionReviewOutputSchema>;

export async function medicationInteractionReview(input: MedicationInteractionReviewInput): Promise<MedicationInteractionReviewOutput> {
  return medicationInteractionReviewFlow(input);
}

const medicationInteractionReviewPrompt = ai.definePrompt({
  name: 'medicationInteractionReviewPrompt',
  input: {schema: MedicationInteractionReviewInputSchema},
  output: {schema: MedicationInteractionReviewOutputSchema},
  prompt: `You are a pharmacist expert specializing in medication interactions.

You will review the following list of medications for potential interactions and considerations.

Medication List: {{{medicationList}}}

Provide a detailed review of any potential interactions, side effects, or other considerations a doctor should be aware of when prescribing these medications together.`,
});

const medicationInteractionReviewFlow = ai.defineFlow(
  {
    name: 'medicationInteractionReviewFlow',
    inputSchema: MedicationInteractionReviewInputSchema,
    outputSchema: MedicationInteractionReviewOutputSchema,
  },
  async input => {
    const {output} = await medicationInteractionReviewPrompt(input);
    return output!;
  }
);
