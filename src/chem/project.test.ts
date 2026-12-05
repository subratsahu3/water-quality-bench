import { describe, expect, it } from 'vitest';
import { analyzeAlkalinity, analyzeEdtaTitration, calculateConductivity, calibratePhElectrode } from './waterLab';

describe('Water Quality Wet Lab Bench', () => {
  it('calibrates pH, EDTA hardness, and alkalinity speciation accurately', () => {
    const ph = calibratePhElectrode({ tempC: 25, mvAtPh4: 177.5, mvAtPh7: 0, mvAtPh10: -178.1, sampleMv: -35.5 });
    expect(ph.electrodeOk).toBe(true);
    expect(ph.samplePh).toBeCloseTo(7.6, 1);
    expect(calculateConductivity({ measuredEcUsCm: 500, tempC: 25 }).ec25uScm).toBeCloseTo(500, 1);
    const edta = analyzeEdtaTitration({ sampleVolumeMl: 50, edtaMolarity: 0.01, totalEdtaUsedMl: 12.5, caEdtaUsedMl: 8.0, buretteCurrentMl: 13 });
    expect(edta.totalHardnessMgLAsCaCO3).toBeCloseTo(250.2, 0);
    const alk = analyzeAlkalinity({ sampleVolumeMl: 50, acidNormality: 0.02, pVolumeMl: 2, mAdditionalVolumeMl: 8 });
    expect(alk.carbonateMgL).toBeCloseTo(80, 1);
  });
});
