/*
 * Run every test in a timezone with daylight-saving changes, so date logic
 * (streaks, daily goal, reminder times) is exercised across 23h/25h days.
 * Set here, before Jest starts its workers, because Node reads TZ at startup.
 */
module.exports = async () => {
  process.env.TZ = 'America/New_York';
};
