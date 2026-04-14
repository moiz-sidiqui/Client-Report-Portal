# Identified Gaps

1. No persistent storage — client profiles reset on page refresh. 
   V1 production build would use SQLite on Railway.

2. No Canva export — PDF download only implemented. 
   PRD marks Canva export as ambiguous; PDF is the confirmed primary output.

3. SACS/TCC visual templates not provided — layout recreated from 
   PRD descriptions and timestamp references. Sample PDFs from the 
   team would allow pixel-perfect matching.

4. Private Reserve Target formula assumes insurance deductibles are 
   entered as a single total. PRD references this field but does not 
   specify whether it comes from individual policy deductibles or a 
   pre-agreed lump sum.

5. No "last quarter values" pre-fill — demo uses blank fields for 
   balance entry. Production build would store previous quarter 
   balances in SQLite and pre-populate.

6. Account numbers shown as last 4 digits only — full account 
   numbers are never stored, matching the firm's security posture.
