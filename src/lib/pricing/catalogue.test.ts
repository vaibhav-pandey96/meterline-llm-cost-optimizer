import { describe, expect, it } from "vitest";
import { MODEL_CATALOGUE } from "./catalogue";

describe("Model pricing catalogue", () => {
  it("contains unique model IDs", () => {
    const ids = MODEL_CATALOGUE.map((model) => model.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("covers all six providers", () => {
    const providers = new Set(
      MODEL_CATALOGUE.map((model) => model.provider),
    );

    expect(providers).toEqual(
      new Set([
        "openai",
        "anthropic",
        "google",
        "mistral",
        "deepseek",
        "groq",
      ]),
    );
  });

  it("contains at least two models per provider", () => {
    const providers = new Set(
      MODEL_CATALOGUE.map((model) => model.provider),
    );

    for (const provider of providers) {
      const models = MODEL_CATALOGUE.filter(
        (model) => model.provider === provider,
      );

      expect(models.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("contains valid token prices", () => {
    for (const model of MODEL_CATALOGUE) {
      expect(
        Number.isFinite(model.rates.inputPerMillion),
      ).toBe(true);

      expect(
        Number.isFinite(model.rates.outputPerMillion),
      ).toBe(true);

      expect(model.rates.inputPerMillion)
        .toBeGreaterThanOrEqual(0);

      expect(model.rates.outputPerMillion)
        .toBeGreaterThanOrEqual(0);
    }
  });

  it("contains valid pricing sources and verification dates", () => {
    for (const model of MODEL_CATALOGUE) {
      expect(model.sourceUrl).toMatch(/^https:\/\//);
      expect(model.lastVerified).toMatch(
        /^\d{4}-\d{2}-\d{2}$/,
      );
    }
  });

  it("contains quality evidence for supported tasks only", () => {
    for (const model of MODEL_CATALOGUE) {
      for (const [task, quality] of Object.entries(
        model.taskQuality ?? {},
      )) {
        expect(model.supportedTasks).toContain(task);
        expect(quality.reason.length).toBeGreaterThan(0);
        expect(quality.sourceUrl).toMatch(/^https:\/\//);
      }
    }
  });

  it("contains valid batch discounts", () => {
    for (const model of MODEL_CATALOGUE) {
      if (!model.batch.supported) continue;

      expect(model.batch.inputMultiplier)
        .toBeGreaterThan(0);

      expect(model.batch.inputMultiplier)
        .toBeLessThanOrEqual(1);

      expect(model.batch.outputMultiplier)
        .toBeGreaterThan(0);

      expect(model.batch.outputMultiplier)
        .toBeLessThanOrEqual(1);
    }
  });
});