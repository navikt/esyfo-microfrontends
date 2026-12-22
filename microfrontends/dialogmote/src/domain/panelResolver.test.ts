import type { BrevDto, SvarTypeDto } from "@schema/brevSchema";
import { describe, expect, it } from "vitest";
import { resolvePanel } from "./panelResolver";
import { createBrev } from "./test-utils/brev";

describe("resolvePanel", () => {
  const createSvar = (svarType: SvarTypeDto): NonNullable<BrevDto["svar"]> => ({
    svarTidspunkt: "2024-01-20T10:00:00.000Z",
    svarType,
    svarTekst: null,
  });
  const expectedHref = "http://localhost:3000/syk/dialogmoter/sykmeldt";
  const svarTypeCases = [
    {
      svarType: "KOMMER",
      expectedTag: {
        text: "Du har takket ja",
        variant: "success-moderate",
      },
    },
    {
      svarType: "KOMMER_IKKE",
      expectedTag: {
        text: "Du ønsker å avlyse",
        variant: "neutral-moderate",
      },
    },
    {
      svarType: "NYTT_TID_STED",
      expectedTag: {
        text: "Du ønsker å endre tid eller sted",
        variant: "neutral-moderate",
      },
    },
  ] as const;

  const expectCommonPanelFields = (
    panel: ReturnType<typeof resolvePanel>,
    expectedAlertStyle: "info" | "success" = "info",
  ) => {
    expect(panel.panelId).toBe("dialogmote-panel");
    expect(panel.alertStyle).toBe(expectedAlertStyle);
    expect(panel.headingText).toBe("Du er innkalt til dialogmøte");
    expect(panel.href).toBe(`${expectedHref}/moteinnkalling`);
  };

  it("asks the user to respond when innkalt to dialogmøte but has not responded", () => {
    const panel = resolvePanel(
      createBrev({ tid: "2024-02-01T10:00:00" }),
      expectedHref,
    );

    expectCommonPanelFields(panel);
    expect(panel.bodyText).toBe("1. februar 2024 kl. 10.00");
    expect(panel.tag).toEqual({
      text: "Gi beskjed om tid og sted passer",
      variant: "info-moderate",
    });
  });

  it.each(svarTypeCases)(
    "shows correct tag for $svarType response",
    ({ svarType, expectedTag }) => {
      const panel = resolvePanel(
        createBrev({
          svar: createSvar(svarType),
        }),
        expectedHref,
      );

      expectCommonPanelFields(panel, "success");
      expect(panel.tag).toEqual(expectedTag);
    },
  );

  it("asks the user to respond when dialogmøte is rescheduled but user has not responded", () => {
    const panel = resolvePanel(
      createBrev({
        brevType: "NYTT_TID_STED",
      }),
      expectedHref,
    );

    expectCommonPanelFields(panel);
    expect(panel.bodyText).toBe("Møtet med Nav er flyttet");
    expect(panel.tag).toEqual({
      text: "Gi beskjed om tid og sted passer",
      variant: "info-moderate",
    });
  });

  it("shows meeting date when dialogmøte is rescheduled and user has accepted", () => {
    const tid = "2024-02-01T10:00:00";
    const panel = resolvePanel(
      createBrev({
        brevType: "NYTT_TID_STED",
        tid,
        svar: createSvar("KOMMER"),
      }),
      expectedHref,
    );

    expectCommonPanelFields(panel, "success");
    expect(panel.bodyText).toBe("1. februar 2024 kl. 10.00");
    expect(panel.tag).toEqual({
      text: "Du har takket ja",
      variant: "success-moderate",
    });
  });

  it("asks the user to respond when dialogmøte is endret but user has not responded", () => {
    const panel = resolvePanel(
      createBrev({
        brevType: "ENDRET",
      }),
      expectedHref,
    );

    expectCommonPanelFields(panel);
    expect(panel.bodyText).toBe("Møtet med Nav er endret");
    expect(panel.tag).toEqual({
      text: "Gi beskjed om tid og sted passer",
      variant: "info-moderate",
    });
  });

  it("shows meeting date when dialogmøte is endret and user has accepted", () => {
    const tid = "2024-02-01T10:00:00";
    const panel = resolvePanel(
      createBrev({
        brevType: "ENDRET",
        tid,
        svar: createSvar("KOMMER"),
      }),
      expectedHref,
    );

    expectCommonPanelFields(panel, "success");
    expect(panel.bodyText).toBe("1. februar 2024 kl. 10.00");
    expect(panel.tag).toEqual({
      text: "Du har takket ja",
      variant: "success-moderate",
    });
  });

  it("shows the date and time of the meeting from the invitation letter", () => {
    const tid = "2024-06-10T12:30:00";
    const panel = resolvePanel(
      createBrev({
        tid,
      }),
      expectedHref,
    );

    expectCommonPanelFields(panel);
    expect(panel.bodyText).toBe("10. juni 2024 kl. 12.30");
  });
});
