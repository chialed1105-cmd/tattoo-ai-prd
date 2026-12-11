# Tattooist：生成参数与模型逆向核查

核查日期：2026-11-12。对象：本地已取得的 Tattooist Android APK（ai.tattoo.ink.generator）。结论仅代表该安装包的客户端实现，不代表当前服务端配置。

APK SHA-256：`220e082388af408624ef595ae57761a7e40ca63430a9587b3e531fe70357d04b`

## 1. 已确认的内部链路

AI Create：CreationHubViewModel.executeTextCreateGeneration → StabilityViewModel.generatePromptImageAndSaveToDisk → dashboard.e.invokeSuspend → l.n.invokeSuspend → i.a.s → POST `/v2/generate-tattoos`。

界面提示词经 trim 处理后进入 text_prompt；风格、部位、性别、尺寸作为独立参数提交。在这条链路中，未发现客户端按所选风格或部位在 text_prompt 后拼接固定英文描述。

| 用户选择 | 客户端行为 | 本次可确认范围 |
|---|---|---|
| Back（后背） | 使用所选 BodyPartsResponse.id 构造 body_part_preset.id，并设置 preference | 当前后台 Back 的真实 ID 和对应完整英文预设没有取得，不能编造为 back 或“tattoo on the back” |
| On paper | 不构造身体部位对象 | 对象为空；实际 JSON 是省略还是 null 取决于序列化配置，不能把任一写法当作抓包结果 |
| Man / Woman | preference 使用当前 getGenderRatio() 的值 | 性别既影响封面，也进入生成请求；不是只换封面 |
| Unspecified | 当前偏好为 neutral 时，preference 替换为所选部位的 image_neutral 配置值 | image_neutral 在这里用于偏好值，不应仅凭字段名解释为图片 URL |
| Traditional（经典风格） | 将所选 StyleResponse.id 写入 style_preset | 当前后台该项 ID、补充词和权重没有取得；界面标题不是最终提示词 |
| Random（文字） | 在合并后的第一个风格分类中随机取一项 ID | 该方法未排除 random 占位项；分类合并代码会加入该占位项，因此不能保证每次都得到具体风格 ID；候选为空则预设为空 |
| Random（照片） | 先过滤候选中的空白值与 random，再随机取一个 ID | 无有效 ID 时返回失败结果，不继续提交图片任务 |
| Square 等尺寸 | getImageRatio() 写入 aspect_ratio | 与提示词及风格、部位分别传递 |

### 文字请求结构示意

以下仅是按代码恢复的结构，尖括号为解释性占位，**不是抓到的实际请求，也不是竞品最终模型提示词**：

```json
{
  "prompt": {
    "text_prompt": "Clean compass with 4 main directions, fine lines, slight geometric detail",
    "count": "<运行时结果数量>",
    "aspect_ratio": "1:1",
    "style_preset": "<Traditional 配置项的实际 ID>",
    "body_part_preset": {
      "id": "<Back 配置项的实际 ID>",
      "preference": "<当前性别；Unspecified 时取该部位 image_neutral>"
    }
  }
}
```

## 2. 图片生成

CreationHubViewModel → V.o1 → l.I（AiToolsAsyncGenerationRequest）→ l.H.c：multipart 表单的 prompt 字段是 JSON，包含 style_preset、aspect_ratio，以及适用时的 body_part_preset；file 是上传图片，generation_options 单独记录生成数量权益。

照片 Random 的过滤逻辑与文字链路不同，见上表；不能笼统描述为两条链路都会先选出具体风格。

l.H.c 同样对 On paper 不构造身体部位，对 neutral 偏好取所选部位 image_neutral。不同照片流程通过 P.y1.u 分发到图片转换、宠物、人像接口；i.a 中保留同步与异步接口声明。不能把任一未实测分支声称为每次都会执行。

| 接口声明 | 用途 |
|---|---|
| /v2/generate-tattoos | 文字创建 |
| /v2/image-to-tattoos-with-style-async | 通用图片转纹身异步任务 |
| /v2/portrait-to-tattoo-with-style-async | 人像转纹身异步任务 |
| /v2/pet-to-tattoo-with-style-async | 宠物转纹身异步任务 |
| 上述异步路径下 /tasks?taskId=… | 查询任务 |

旧 styleImage 路径另有 /v2/image-to-tattoo-with-style，不能与当前 CreationHub 的统一照片任务混为同一入口。

## 3. 为什么还不能给出“Back / Traditional 的完整提示词”

StyleCatalogRepository 通过 Firestore 的 styles 与 stylesCatalog 集合取得风格与分类。StyleResponse 的数据结构包含 complementary_prompt、complementary_prompt_weight、cfg_scale、image_strength、style_preset 等；BodyPartsResponse 包含 complementary_prompt、image_male_prompt、image_female_prompt、image_neutral 等。

这些字段存在，只证明客户端能接收该种结构。对 APK 中 getComplementaryPrompt / getComplementaryPromptWeight 的直接调用引用检索未命中；已还原的文字提交链路直接发送 ID，没有读取这些补充词拼接 text_prompt。

本次没有取得当前远端配置响应，也没有服务端最终送入模型的提示词。即使取得某项 complementary_prompt，也需进一步确认服务端当前是否使用、如何组合。不能把常见的 Traditional 风格描述或自行拟定模板称为竞品原文。

## 4. 实际 AI 模型：尚未确认

客户端使用产品自有网关：`https://tattooist-prod-gateway-85qv4kbe.nw.gateway.dev/`。已追踪请求体中没有 model、engine 或供应商字段；已检查的 GenerationTaskResponse / GenerationArtifact 返回结构主要为任务、状态、图片和错误信息，没有明确模型型号。

StabilityViewModel、stabilityApiRepository 的命名是历史或架构线索，**不能证明线上使用 Stability AI，更不能据此确定 SDXL、SD3 或任何具体版本**。安装包字符串检索也未提供可闭环确认的供应商模型标识。因此本报告不猜测 Flux、OpenAI 或其他模型。

要继续确认，需要以下任一证据：当前生成接口明确返回的供应商/模型字段、合法取得的远端模型配置、或服务端模型调用配置/日志。本次 ADB 未发现连接设备，未取得运行态响应；即使重新连接，服务端若不透出模型信息，客户端逆向也无法保证取得真实型号。

[下载本次核对的代码片段](generation-reverse-evidence.txt)。

## 5. 对 Tattoo AI 需求的影响

- 保留独立的 prompt / style ID / body part ID / preference / aspect ratio 参数，不把封面图当作生成素材。
- 用户可见的提示词与后台合成模板分开维护；本次没有据猜测补写“竞品完整模板”。
- 本品最终风格、部位提示词模板与模型选型仍需独立配置、验证效果和成本。

## 6. 可复核代码位置

| 证据 | 位置 |
|---|---|
| 文本 trim 与生成调用 | CreationHubViewModel.executeTextCreateGeneration，约785–801行 |
| Random 取具体 ID | StabilityViewModel.resolveCreateStylePresetForTextToImage，2879–2895行 |
| On paper、部位及 neutral 分支 | dashboard.e.invokeSuspend 指令转储，152–204行 |
| 请求封装与接口调用 | l.n.invokeSuspend，50–52行；PromptData 字段与构造器 |
| 文字接口 | i.a.s，119–120行 |
| 照片 Random 过滤与选择 | l.H.c 指令转储，1205–1244行 |
| 合并风格列表加入 random 占位 | l.U0，128–153行 |
| 图片 prompt JSON 与 body_part_preset | l.H.c 指令转储，1258–1363行 |
| 风格远端集合 | l.T0.invokeSuspend：styles；l.S0.invokeSuspend：stylesCatalog |
| 配置字段 | StyleResponse、BodyPartsResponse 的序列化注解 |

行号对应本次反编译结果。混淆代码部分无法还原为可靠 Java 控制流，相关判断使用 JADX DEBUG 指令转储核对；反编译器生成的 UnsupportedOperationException 不是产品的运行行为。

## 6. 偏好与封面核查（2026-11-12 补充）

同一 AI Create 分类下：S.p.e 根据 male / female / neutral 选择部位封面。male → image_male；female → image_female；neutral 将 image_neutral 转为小写，male 取男版，female 取女版，其他值取女版。这不是独立的中性图片 URL。On paper 另有本地资源回退。

风格渲染 S.p.o 读取 StyleResponse.image，无性别封面分支；StyleResponse 没有男 / 女封面字段。同一配置下三组选项使用同一套风格图。不同模式或图片类别的数据集变化不能等同于性别变化。

截图 S112（切换前 Unspecified）、S116（Man）、S118（Woman）确认：Shoulder 为玫瑰 / 骷髅 / 玫瑰；Chest 为狮子 / 狮子 / 彩色花纹；Arm 为黑色纹样 / 彩色纹身 / 黑色纹样。Traditional 鹰头、New School 彩色猫头鹰与 Random 骰子保持一致。其余部位未逐项取得三组选项的完整封面实拍。
