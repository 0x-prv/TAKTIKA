import { generateAndSaveInsights } from "../src/services/insights.service";

generateAndSaveInsights({
  fixtureId: 18179551,
  homeTeam: "Austria",
  awayTeam: "Baguhin mo to sa totoong away team",
  minute: 10,
  homeScore: 0,
  awayScore: 0,
}).then(() => {
  console.log("✅ Test done!");
  process.exit(0);
});