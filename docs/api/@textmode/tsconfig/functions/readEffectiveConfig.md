[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / readEffectiveConfig

# Function: readEffectiveConfig()

```ts
function readEffectiveConfig(project): EffectiveTypeScriptConfig;
```

Run `tsc --showConfig` to obtain the effective TypeScript configuration for a project.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `project` | [`ResolvedTypeScriptProject`](../interfaces/ResolvedTypeScriptProject.md) | Resolved project metadata. |

## Returns

[`EffectiveTypeScriptConfig`](../interfaces/EffectiveTypeScriptConfig.md)

Parsed JSON output from `tsc --showConfig`.
