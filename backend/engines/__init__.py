"""EPI Seven-Engine Academic Integrity Pipeline.

Engine 1: ExactMatchEngine       — Verbatim similarity detection
Engine 2: PartialMatchEngine     — Modified / partial similarity detection
Engine 3: SemanticMatchEngine    — NLP vector & semantic similarity detection
Engine 4: ParaphraseEngine       — Conceptual / rephrased text detection
Engine 5: AcademicSearchEngine   — Multi-source free academic & repository search
Engine 6: AIDetectionEngine      — Independent bilingual AI-probability analyzer
Engine 7: VerifierAggregator     — Deduplication, verification, and Turnitin-style reporting
"""
