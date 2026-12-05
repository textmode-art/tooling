[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/lint](../README.md) / createLintConfig

# Function: createLintConfig()

```ts
function createLintConfig(options?): Config<RulesConfig>[];
```

Create a composed ESLint flat configuration for browser libraries or Node.js tooling.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `options?` | [`CreateLintConfigOptions`](../interfaces/CreateLintConfigOptions.md) | Optional environment, glob, ignore, and rule overrides. |

## Returns

`Config`\<`RulesConfig`\>[]

ESLint flat configuration array.

## Example

```ts
import { createLintConfig } from '@textmode/lint';

export default createLintConfig({ environment: 'node' });
```
