import { ImageResponse } from "next/og";

import { getPublicReport } from "@/lib/reports";

export const alt = "TokenPilot LLM optimization report";

export const size = {
    width: 1200,
    height: 630,
};

export const contentType = "image/png";

interface ImageProps {
    params: Promise<{
        id: string;
    }>;
}

const currency = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
});

export default async function OpenGraphImage({
    params,
}: ImageProps) {
    const { id } = await params;

    const report = await getPublicReport(id);

    if (!report) {
        return new Response("Report not found", {
            status: 404,
        });
    }

    const { totals, lines } = report;

    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    backgroundColor: "#0f172a",
                    color: "#ffffff",
                    padding: "64px",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            fontSize: 36,
                            fontWeight: 700,
                        }}
                    >
                        TokenPilot
                    </div>

                    <div
                        style={{
                            display: "flex",
                            fontSize: 22,
                            color: "#94a3b8",
                        }}
                    >
                        LLM Cost Optimizer
                    </div>
                </div>

                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                    }}
                >
                    <div
                        style={{
                            fontSize: 30,
                            color: "#cbd5e1",
                        }}
                    >
                        Estimated annual savings
                    </div>

                    <div
                        style={{
                            fontSize: 82,
                            fontWeight: 700,
                            color: "#34d399",
                            marginTop: 10,
                        }}
                    >
                        {currency.format(totals.annualSavings)}
                    </div>

                    <div
                        style={{
                            display: "flex",
                            fontSize: 30,
                            marginTop: 12,
                        }}
                    >
                        {`${totals.savingsPercentage.toFixed(1)}% potential cost reduction`}
                    </div>
                </div>

                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        backgroundColor: "#1e293b",
                        borderRadius: 16,
                        padding: "24px",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                        }}
                    >
                        <div
                            style={{
                                fontSize: 22,
                                color: "#94a3b8",
                            }}
                        >
                            Current monthly cost
                        </div>

                        <div style={{ fontSize: 34, fontWeight: 700 }}>
                            {currency.format(totals.baselineCost)}
                        </div>
                    </div>

                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                        }}
                    >
                        <div
                            style={{
                                fontSize: 22,
                                color: "#94a3b8",
                            }}
                        >
                            Optimized monthly cost
                        </div>

                        <div
                            style={{
                                fontSize: 34,
                                fontWeight: 700,
                                color: "#34d399",
                            }}
                        >
                            {currency.format(totals.optimizedCost)}
                        </div>
                    </div>
                </div>

                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 20,
                        color: "#94a3b8",
                    }}
                >
                    <div style={{ display: "flex" }}>
                        {`${lines.length} workload(s) analyzed`}
                    </div>

                    <div style={{ display: "flex" }}>
                        Calculate your own savings
                    </div>
                </div>
            </div>
        ),
        {
            ...size,
        },
    );
}