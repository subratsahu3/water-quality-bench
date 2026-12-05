import { useMemo, useState } from 'react';
import { Beaker, Download } from 'lucide-react';
import {
  analyzeAlkalinity,
  analyzeEdtaTitration,
  calculateConductivity,
  calibratePhElectrode,
  evaluateWetLabQc,
} from '../chem/waterLab';
import { downloadTextFile } from '../utils/ioUtils';
import { ScientificPlot } from './ScientificPlot';

export function WaterLabPanel() {
  const [tempC, setTempC] = useState(25.0);
  const [mvAtPh4, setMvAtPh4] = useState(176.2);
  const [mvAtPh7, setMvAtPh7] = useState(1.8);
  const [mvAtPh10, setMvAtPh10] = useState(-175.4);
  const [sampleMv, setSampleMv] = useState(-24.5);

  const [measuredEc, setMeasuredEc] = useState(485);
  const [tdsFactor, setTdsFactor] = useState(0.65);

  const [sampleVolMl, setSampleVolMl] = useState(50);
  const [edtaMolarity, setEdtaMolarity] = useState(0.01);
  const [totalEdtaUsed, setTotalEdtaUsed] = useState(14.2);
  const [caEdtaUsed, setCaEdtaUsed] = useState(9.1);
  const [buretteMl, setBuretteMl] = useState(10.0);

  const [acidNormality, setAcidNormality] = useState(0.02);
  const [pVolMl, setPVolMl] = useState(2.4);
  const [mAddVolMl, setMAddVolMl] = useState(8.8);

  const [dup1, setDup1] = useState(284.2);
  const [dup2, setDup2] = useState(287.6);
  const [spikedVal, setSpikedVal] = useState(333.5);
  const [spikeAdded, setSpikeAdded] = useState(50.0);

  const phRes = useMemo(
    () => calibratePhElectrode({ tempC, mvAtPh4, mvAtPh7, mvAtPh10, sampleMv }),
    [tempC, mvAtPh4, mvAtPh7, mvAtPh10, sampleMv]
  );

  const condRes = useMemo(
    () => calculateConductivity({ measuredEcUsCm: measuredEc, tempC, tdsFactor }),
    [measuredEc, tempC, tdsFactor]
  );

  const edtaRes = useMemo(
    () =>
      analyzeEdtaTitration({
        sampleVolumeMl: sampleVolMl,
        edtaMolarity,
        totalEdtaUsedMl: totalEdtaUsed,
        caEdtaUsedMl: caEdtaUsed,
        buretteCurrentMl: buretteMl,
      }),
    [sampleVolMl, edtaMolarity, totalEdtaUsed, caEdtaUsed, buretteMl]
  );

  const alkRes = useMemo(
    () =>
      analyzeAlkalinity({
        sampleVolumeMl: sampleVolMl,
        acidNormality,
        pVolumeMl: pVolMl,
        mAdditionalVolumeMl: mAddVolMl,
      }),
    [sampleVolMl, acidNormality, pVolMl, mAddVolMl]
  );

  const qcRes = useMemo(
    () =>
      evaluateWetLabQc({
        duplicate1: dup1,
        duplicate2: dup2,
        unspikedSample: dup1,
        spikedSample: spikedVal,
        spikeAdded,
      }),
    [dup1, dup2, spikedVal, spikeAdded]
  );

  return (
    <div className="module-grid">
      <aside className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Beaker size={17} />
              4. Water Quality Bench Lab
            </h2>
            <p className="panel-subtitle">Supervised wet-chemistry &amp; electrode procedures</p>
          </div>
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Solution Temperature</span>
            <span className="control-value">{tempC.toFixed(1)} °C</span>
          </div>
          <input type="range" min={10} max={45} step={0.5} value={tempC} onChange={(e) => setTempC(Number(e.target.value))} />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Sample Electrode Potential (mV)</span>
            <span className="control-value">{sampleMv.toFixed(1)} mV</span>
          </div>
          <input type="range" min={-250} max={250} step={1} value={sampleMv} onChange={(e) => setSampleMv(Number(e.target.value))} />
        </div>

        <div className="two-col" style={{ gap: '0.5rem', marginBottom: '0.8rem' }}>
          <div>
            <div className="control-label"><span>Buffer 4 mV</span></div>
            <input type="number" step={0.5} value={mvAtPh4} onChange={(e) => setMvAtPh4(Number(e.target.value))} />
          </div>
          <div>
            <div className="control-label"><span>Buffer 7 mV</span></div>
            <input type="number" step={0.5} value={mvAtPh7} onChange={(e) => setMvAtPh7(Number(e.target.value))} />
          </div>
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Buffer 10.01 mV</span>
          </div>
          <input type="number" step={0.5} value={mvAtPh10} onChange={(e) => setMvAtPh10(Number(e.target.value))} />
        </div>

        <hr className="divider" />
        <div className="two-col" style={{ gap: '0.5rem', marginBottom: '0.8rem' }}>
          <div>
            <div className="control-label"><span>EC (µS/cm)</span></div>
            <input type="number" value={measuredEc} onChange={(e) => setMeasuredEc(Number(e.target.value))} />
          </div>
          <div>
            <div className="control-label"><span>TDS Factor</span></div>
            <input type="number" step={0.05} value={tdsFactor} onChange={(e) => setTdsFactor(Number(e.target.value))} />
          </div>
        </div>

        <hr className="divider" />
        <div className="control-group">
          <div className="control-label">
            <span>Virtual Burette (EDTA Added)</span>
            <span className="control-value">{buretteMl.toFixed(1)} mL</span>
          </div>
          <input
            type="range"
            min={0}
            max={25}
            step={0.1}
            value={buretteMl}
            onChange={(e) => setBuretteMl(Number(e.target.value))}
          />
          <div className="btn-row" style={{ marginTop: '0.45rem' }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setBuretteMl((v) => Math.min(25, Number((v + 0.5).toFixed(1))))}>
              +0.5 mL Dropwise
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setBuretteMl(totalEdtaUsed)}>
              Jump to Endpoint
            </button>
          </div>
        </div>

        <div className="two-col" style={{ gap: '0.5rem', marginBottom: '0.8rem' }}>
          <div>
            <div className="control-label"><span>Sample Vol (mL)</span></div>
            <input type="number" value={sampleVolMl} onChange={(e) => setSampleVolMl(Number(e.target.value))} />
          </div>
          <div>
            <div className="control-label"><span>EDTA (M)</span></div>
            <input type="number" step={0.001} value={edtaMolarity} onChange={(e) => setEdtaMolarity(Number(e.target.value))} />
          </div>
          <div>
            <div className="control-label"><span>Total EDTA (mL)</span></div>
            <input type="number" step={0.1} value={totalEdtaUsed} onChange={(e) => setTotalEdtaUsed(Number(e.target.value))} />
          </div>
          <div>
            <div className="control-label"><span>Ca-only EDTA (mL)</span></div>
            <input type="number" step={0.1} value={caEdtaUsed} onChange={(e) => setCaEdtaUsed(Number(e.target.value))} />
          </div>
        </div>

        <div className="two-col" style={{ gap: '0.5rem', marginBottom: '0.8rem' }}>
          <div>
            <div className="control-label"><span>P-Vol (mL)</span></div>
            <input type="number" step={0.1} value={pVolMl} onChange={(e) => setPVolMl(Number(e.target.value))} />
          </div>
          <div>
            <div className="control-label"><span>M-Add Vol (mL)</span></div>
            <input type="number" step={0.1} value={mAddVolMl} onChange={(e) => setMAddVolMl(Number(e.target.value))} />
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            const log = [
              `parameter,value,unit`,
              `pH,${phRes.samplePh.toFixed(2)},pH`,
              `Electrode_Slope_Pct,${phRes.slopeEfficiencyPct.toFixed(1)},%`,
              `EC_25C,${condRes.ec25uScm.toFixed(1)},uS/cm`,
              `TDS,${condRes.tdsMgL.toFixed(1)},mg/L`,
              `Total_Hardness,${edtaRes.totalHardnessMgLAsCaCO3.toFixed(1)},mg/L CaCO3`,
              `Ca_Hardness,${edtaRes.caHardnessMgLAsCaCO3.toFixed(1)},mg/L CaCO3`,
              `Mg_Hardness,${edtaRes.mgHardnessMgLAsCaCO3.toFixed(1)},mg/L CaCO3`,
              `P_Alkalinity,${alkRes.pAlkalinityMgL.toFixed(1)},mg/L CaCO3`,
              `Total_Alkalinity,${alkRes.mTotalAlkalinityMgL.toFixed(1)},mg/L CaCO3`,
              `QC_RPD_Pct,${qcRes.rpdPercent.toFixed(2)},%`,
              `QC_Spike_Recovery_Pct,${qcRes.spikeRecoveryPercent.toFixed(1)},%`,
            ].join('\n');
            downloadTextFile('water_lab_logsheet.csv', log);
          }}
        >
          <Download size={14} />
          Export Lab Logsheet CSV
        </button>
      </aside>

      <div className="canvas-stack">
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Calibrated pH</div>
            <div className="kpi-value">{phRes.samplePh.toFixed(2)}</div>
            <div className="kpi-sub">
              Slope {phRes.slopeEfficiencyPct.toFixed(1)}%{' '}
              <span className={`badge ${phRes.electrodeOk ? 'badge-ok' : 'badge-err'}`}>
                {phRes.electrodeOk ? 'CAL OK' : 'RECAL'}
              </span>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Conductivity @ 25°C</div>
            <div className="kpi-value">{condRes.ec25uScm.toFixed(1)} µS/cm</div>
            <div className="kpi-sub">TDS ≈ {condRes.tdsMgL.toFixed(1)} mg/L</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Total Hardness</div>
            <div className="kpi-value">{edtaRes.totalHardnessMgLAsCaCO3.toFixed(1)} mg/L</div>
            <div className="kpi-sub">
              Ca: {edtaRes.caHardnessMgLAsCaCO3.toFixed(0)} · Mg: {edtaRes.mgHardnessMgLAsCaCO3.toFixed(0)} ({edtaRes.classification})
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Total Alkalinity</div>
            <div className="kpi-value">{alkRes.mTotalAlkalinityMgL.toFixed(1)} mg/L</div>
            <div className="kpi-sub">{alkRes.dominantSpecies}</div>
          </div>
        </div>

        <div className="panel" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: edtaRes.indicatorColor,
                border: '2px solid #e2e8f0',
                boxShadow: `0 0 12px ${edtaRes.indicatorColor}`,
              }}
            />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Eriochrome Black T Flask Color Indicator</div>
              <div className="panel-subtitle">{edtaRes.indicatorStage}</div>
            </div>
          </div>
          <span className="badge badge-info">
            Equivalence Volume: {edtaRes.equivalenceVolMl.toFixed(2)} mL EDTA
          </span>
        </div>

        <ScientificPlot
          title="EDTA Complexometric Hardness Titration Curve"
          subtitle="pM = −log₁₀([Mg²⁺/Ca²⁺]free) vs mL of 0.01 M EDTA titrant at pH 10 NH₃/NH₄Cl buffer"
          xLabel="EDTA Titrant Added (mL)"
          yLabel="pM (−log₁₀[M²⁺])"
          series={[
            {
              label: 'pM Titration Curve',
              x: edtaRes.volumesMl,
              y: edtaRes.pMgCurve,
              color: '#38bdf8',
            },
          ]}
          markers={[
            {
              x: buretteMl,
              y:
                edtaRes.pMgCurve[
                  Math.min(
                    edtaRes.pMgCurve.length - 1,
                    Math.max(0, Math.round((buretteMl / Math.max(1, edtaRes.volumesMl[edtaRes.volumesMl.length - 1])) * (edtaRes.pMgCurve.length - 1)))
                  )
                ],
              label: `Burette (${buretteMl.toFixed(1)} mL)`,
              color: edtaRes.indicatorColor,
            },
          ]}
          exportFilename="water_edta_titration.png"
        />

        <div className="two-col">
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">Alkalinity Speciation (P &amp; M Method)</h3>
            </div>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Species</th>
                    <th>Concentration (mg/L CaCO₃)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>P-Alkalinity (pH 8.3)</td><td>{alkRes.pAlkalinityMgL.toFixed(1)}</td></tr>
                  <tr><td>M-Total Alkalinity (pH 4.5)</td><td>{alkRes.mTotalAlkalinityMgL.toFixed(1)}</td></tr>
                  <tr><td>Hydroxide (OH⁻)</td><td>{alkRes.hydroxideMgL.toFixed(1)}</td></tr>
                  <tr><td>Carbonate (CO₃²⁻)</td><td>{alkRes.carbonateMgL.toFixed(1)}</td></tr>
                  <tr><td>Bicarbonate (HCO₃⁻)</td><td>{alkRes.bicarbonateMgL.toFixed(1)}</td></tr>
                </tbody>
              </table>
            </div>
            <div className="control-group" style={{ marginTop: '0.75rem' }}>
              <div className="control-label"><span>H₂SO₄ Titrant Normality (N)</span></div>
              <input type="number" step={0.01} value={acidNormality} onChange={(e) => setAcidNormality(Number(e.target.value))} />
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">Laboratory QA/QC Checks (RPD &amp; Spike Recovery)</h3>
            </div>
            <div className="two-col" style={{ gap: '0.5rem' }}>
              <div className="control-group">
                <div className="control-label"><span>Duplicate 1 (mg/L)</span></div>
                <input type="number" step={0.1} value={dup1} onChange={(e) => setDup1(Number(e.target.value))} />
              </div>
              <div className="control-group">
                <div className="control-label"><span>Duplicate 2 (mg/L)</span></div>
                <input type="number" step={0.1} value={dup2} onChange={(e) => setDup2(Number(e.target.value))} />
              </div>
              <div className="control-group">
                <div className="control-label"><span>Spiked Result (mg/L)</span></div>
                <input type="number" step={0.1} value={spikedVal} onChange={(e) => setSpikedVal(Number(e.target.value))} />
              </div>
              <div className="control-group">
                <div className="control-label"><span>Spike Added (mg/L)</span></div>
                <input type="number" step={0.1} value={spikeAdded} onChange={(e) => setSpikeAdded(Number(e.target.value))} />
              </div>
            </div>
            <div className="btn-row" style={{ marginTop: '0.4rem' }}>
              <span className={`badge ${qcRes.rpdPass ? 'badge-ok' : 'badge-err'}`}>
                RPD: {qcRes.rpdPercent.toFixed(2)}% ({qcRes.rpdPass ? '≤10% PASS' : 'FAIL'})
              </span>
              <span className={`badge ${qcRes.spikePass ? 'badge-ok' : 'badge-err'}`}>
                Spike Recovery: {qcRes.spikeRecoveryPercent.toFixed(1)}% ({qcRes.spikePass ? '85–115% PASS' : 'FAIL'})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
