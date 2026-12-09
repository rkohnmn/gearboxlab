# GitHub Discussions Guidelines

GitHub Discussions is the home for open-ended engineering exchange around GearboxLab.

## Recommended Categories

1. **Q&A & Build Tuning**: Questions about AEG gearbox physics, PME margins, cylinder-to-barrel volume ratios, or using GearboxLab's oscilloscope and Pareto optimizer.
2. **Empirical Bench Data**: Sharing real-world motor current oscilloscope CSVs, chronograph logs, and spring force measurements to expand GearboxLab's empirical validation corpus.
3. **LabKernel Plugins & Models**: Sharing custom `LabKernel.registerPart` hardware definitions or alternative `LabKernel.registerModel` physics backends.
4. **Architecture & RFCs**: Proposals for P1/P2 roadmap items (such as modularization, Web Worker solver contexts, or higher-fidelity pneumatic models).

## Good Discussion Habits

- Export and attach a signed `gearboxlab-repro-v1` JSON bundle whenever discussing a specific build result so others can reproduce your exact `stateHash`.
- Distinguish **simulated predictions** from **measured bench telemetry** clearly.
