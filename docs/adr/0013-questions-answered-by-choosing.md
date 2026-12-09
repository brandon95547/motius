# 13. A lesson's step can be answered by choosing

## Context

Counting intervals teaches the distance between two notes. Playing them is what
Melodic intervals does, and guessing by ear is not wanted (2026-11-28).

## Choice

A step may carry a `choice` (`ExerciseStep.choice`): keys to mark, the answers,
and the right one. The run holds the answers chosen (`SessionState.chosen`) and
takes two events, `choose` and `next`. Keys pressed are not answers. The stage
asks it (`StepChoice`), loaded the first time such a lesson opens.

## Why

A question to choose is still a step of a run, so progress, mistakes, results
and badges need nothing of their own.
