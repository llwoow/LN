> 图片版归档：正文对应对话导出材料；将导出文本中的 9 个原始图片资源链接改为 Markdown 图片嵌入，其他外部来源链接保留为可点击链接。原对话分享链接不在用户提供的导出文件中，故未编造。\n\n# **电机学第六章：同步电机总结复习**

这次我们不按照教材逐节重新念一遍，而是把同步电机整章串成一套完整的知识体系：**工作原理 → 电磁关系 → 等效电路 → 功率与转矩 → 运行特性 → 并联运行 → 同步电动机应用。**

重点是弄清楚各个公式为什么成立、物理量之间有什么联系，以及考试如何出题。

复习目标：建立完整知识地图，区分易混概念，掌握核心计算与分析题。

# **一、先建立整章知识地图**

## **同步电机**

**核心：转子磁场与定子旋转磁场同步旋转**

**1. 基本原理**

旋转磁场、同步转速、极数、频率、功角

**2. 结构与分类**

隐极式、凸极式、励磁系统

**3. 电磁关系**

电势方程、同步电抗、相量图

**4. 功率与运行**

功角特性、电磁功率、静态稳定

**5. 发电机运行**

空载、负载、外特性、调节特性

**6. 电动机运行**

功角、励磁调节、V形曲线、启动

**最终归结：有功功率主要由功角决定，无功功率主要受励磁影响。**

# **二、同步电机的基本原理**

## **1. 什么叫同步？**

三相交流电通入定子三相绕组，产生旋转磁场。

旋转磁场的转速：

\[ n_1=\frac{60f}{p}=\frac{120f}{P} \]

其中：

- \(f\)：电源频率，Hz。
- \(p\)：极对数。
- \(P\)：磁极总数。
- \(n_1\)：同步转速，r/min。

转子通过直流励磁产生固定极性的磁场。

当转子磁场与定子旋转磁场相互作用时，转子可以被牵引到同步转速。

![JADA064 アプリケーション概要 | TI.com](https://images.openai.com/static-rsc-4/8j_PWh9FXAAZOq-SKZQgzdcwwanHS-Vjk69oZGZj53i-GfOZ9Sd_4O-vShcCd9H6qq6RvGGMo0Gn0ttedkJZXz12NXYtgxOia-EN6CiSDPvQtWvR4JhpWKYkyHAeRKUoQMOlput9SVuLtleZVAthe-RZgSNgi4NuOAEhWFfjHKI?purpose=inline)

[ti.com](https://www.ti.com/document-viewer/ja-jp/lit/html/JADA064?utm_source=chatgpt.com)

**最重要的结论：**

\[ n=n_1 \]

同步电机正常稳态运行时，转子转速等于定子旋转磁场转速。

因此：

\[ s=\frac{n_1-n}{n_1}=0 \]

这里特别注意：感应电机依靠转差产生转子感应电流和电磁转矩，而同步电机的转子具有独立励磁磁场，稳态时不需要转差。

## **2. 同步转速计算**

例如：

一台50 Hz、12极同步电机：

\[ n_1=\frac{120\times50}{12}=500\ \mathrm{r/min} \]

再看几个常见考点：

| 频率    | 极数 | 同步转速       |
| ----- | -- | ---------- |
| 50 Hz | 2  | 3000 r/min |
| 50 Hz | 4  | 1500 r/min |
| 50 Hz | 6  | 1000 r/min |
| 50 Hz | 8  | 750 r/min  |
| 50 Hz | 12 | 500 r/min  |
| 60 Hz | 10 | 720 r/min  |

记住：**频率越高，同步转速越高；极数越多，同步转速越低。**

## **3. 同步电机的分类**

![Synchronous generator for power plant : Menzel Motors](https://images.openai.com/static-rsc-4/BjPaFHiru2ls8yH5m92onm5Se9BkkpT9FOxTqg8eJ22rItElf-Buf765VfGO0AGttjULQkv-pLLJn3a7sQo_zxDGYeuZYLRsJqpdDfG7ayv2z159CAFzIO62laH3F_bFM9GRqB7luyIhKeF4dCcLaUvocH8-R7nJKjsrlTRHXZA?purpose=inline)

**隐极式同步电机**

气隙比较均匀，转子直径较小、轴向较长，常用于高速汽轮发电机。

![EET 221 Synchronous Machines Rafiqi Synchronous Machines Introduction](https://images.openai.com/static-rsc-4/sylPCtCaTxWpxOSJ5Z-qTb7TX9T8XLD2ROqSgAp-_9mJFUbwbUgHgoOHt_9QoFqVWA7SXDolzHvrGGTGmbWsgJzSMnDDfRngeso5lnR20-kbfZedeGX3dU1mTiTrWfw-jc95MPToT3LID7nyoGCni8xadw7Has3UamnyjHQnbs4?purpose=inline)

**凸极式同步电机**

转子有明显磁极凸出，气隙不均匀，常用于低速水轮发电机。

| 对比项目    | 隐极式           | 凸极式              |
| ------- | ------------- | ---------------- |
| 气隙      | 均匀            | 不均匀              |
| 转子形状    | 圆柱形           | 突出磁极             |
| 磁极数     | 通常较少          | 通常较多             |
| 主要应用    | 汽轮发电机         | 水轮发电机            |
| 直轴、交轴电抗 | \(X_d=X_q\) | \(X_d\ne X_q\) |

# **三、同步电机的电磁关系与等效电路**

这是整章最重要的计算基础。

## **1. 为什么有同步电抗？**

同步电机定子绕组中流过电流时，会产生电枢磁动势。

电枢磁场与转子励磁磁场共同作用，改变气隙磁场，进而影响电势。

从电路角度看，电枢反应和定子漏磁效应可以合并表示为同步电抗。

\[ X_s=X_\sigma+X_a \]

其中：

- \(X_\sigma\)：定子漏抗。
- \(X_a\)：电枢反应电抗。
- \(X_s\)：同步电抗。

忽略定子电阻时，电压方程可以简化。

## **2. 发电机与电动机的电压方程**

这两个方程一定要区分，不能把正负号混用。

**同步发电机**

电流从发电机流向负载：

\[ \boxed{\dot E_0=\dot U+(R_a+jX_s)\dot I} \]

忽略电阻：

\[ \boxed{\dot E_0=\dot U+jX_s\dot I} \]

**同步电动机**

电流从电源流入电动机：

\[ \boxed{\dot U=\dot E+(R_a+jX_s)\dot I} \]

忽略电阻：

\[ \boxed{\dot U=\dot E+jX_s\dot I} \]

这里：

- \(\dot E_0\)：发电机空载励磁电势。
- \(\dot E\)：电动机内部反电势。
- \(\dot U\)：端电压。
- \(\dot I\)：电枢电流。

两者最直观的区别：发电机内部电势是电压方程的输出端，电动机内部反电势则是电压降的一部分。

## **3. 相量关系必须理解**

为什么出现 \(jX_sI\)？

因为电抗上的电压与电流之间存在90°相位关系：

\[ \dot U_X=jX_s\dot I \]

即电抗电压超前电流90°。

如果负载为感性负载，电流滞后端电压；如果为容性负载，电流超前端电压。

![Synchronous Generator.pdf](https://images.openai.com/static-rsc-4/ImurjO4euH_wXoAiCWMCGkquE0rv80AT6yuhy2SkShbTrAsK8FEB6kfYPHRqz6Aq34uB9z3YKxi3yzgNGKfp2e-7bBgG8Gpgw0c67t3NZpxCZeOSmXz8K9_bmdEZoZHhP1EhzwGsQD52gmlQiHv9WS2OGlbBZF28WBrInpC8W40?purpose=inline)

[slideshare.net](https://www.slideshare.net/slideshow/synchronous-generatorpdf/266255943?utm_source=chatgpt.com)

考试容易考：

- 感性负载：电流滞后电压。
- 容性负载：电流超前电压。
- 纯阻性负载：电流与电压同相。

注意：相量图的方向取决于发电机或电动机的约定，不能脱离电压方程直接背图。

# **四、功角特性与电磁功率**

这是同步电机的核心，也是考试中计算题、稳定性分析题的高频来源。

## **1. 什么是功角？**

功角 \(\delta\) 是内部电势与端电压之间的相位角。

对于忽略电枢电阻的隐极同步发电机：

- 内部电势 \(\dot E_0\) 超前端电压 \(\dot U\)。
- 两者之间的夹角就是功角 \(\delta\)。

对于同步电动机，内部反电势 \(\dot E\) 滞后端电压 \(\dot U\)，功角通常取其夹角的正值。

![PPT - SEE 3433 MESIN ELEKTRIK PowerPoint Presentation, free download - ID:6606539](https://images.openai.com/static-rsc-4/x_8Xle69V-q-mNlxN36603I9kCAQdBDH__hoHufDFszUdYGFYmjxQ8_TZEVstz_pAlCjf8Jqo6hdBJqCZW15Ik_xc3VkqzOZICJSZxyqnXE5ZcKfj6Z_jOPRK_02wwkqVag3Vzc1SV2bCYF47rKq1ll8hDD_Lw517ehvW8lpCCg?purpose=inline)

[slideserve.com](https://www.slideserve.com/quintessa-duran/see-3433-mesin-elektrik?utm_source=chatgpt.com)

**物理意义：**

功角反映转子磁场与定子旋转磁场之间的相对空间位置关系。

功角越大，在一定范围内电磁功率越大。

## **2. 隐极同步电机的功角特性**

忽略电枢电阻：

\[ \boxed{P_e=\frac{3UE_0}{X_s}\sin\delta} \]

这是三相功率，注意不是单相功率。

定义：

\[ P_{\max}=\frac{3UE_0}{X_s} \]

则：

\[ P_e=P_{\max}\sin\delta \]

![Power-Angle Relationship of a Synchronous Machine](https://images.openai.com/static-rsc-4/UWhZV_eBoPTsq7LZkPzurqgznLK5wND0C_5D_5Pgj1_xD8scgsoCOpL-MRQIaouOl8GwRJ1gp-DO3vUKLPsVp1l8uGPhuisDeDDJrWFeUCRtToI6bfsUYUxBVgkEAOVqs6n-0kHVgbDXTbAiyOBOcxJOxLzbhymEbNTDohQ6D0E?purpose=inline)

[engineeringdevotion.com](https://www.engineeringdevotion.com/electric-power-systems/lecture/power-angle-synchronous-machine.html?utm_source=chatgpt.com)

由公式得到：

| 功角             | 电磁功率                 |
| -------------- | -------------------- |
| \(0^\circ\)  | 0                    |
| \(30^\circ\) | \(0.5P_{\max}\)   |
| \(60^\circ\) | \(0.866P_{\max}\) |
| \(90^\circ\) | \(P_{\max}\)      |

因此：

\[ \boxed{\delta=90^\circ\Rightarrow P_e=P_{\max}} \]

这是理想隐极同步电机的最大电磁功率点。

注意：最大功率点不意味着电机可以长期稳定地运行在这个位置。实际运行通常需要留出稳定裕度。

## **3. 凸极同步电机的功角特性**

这里是你之前学习时出现过方向错误的知识点，必须特别记牢。

凸极转子存在直轴和交轴两个不同方向：

- 直轴：沿磁极轴线。
- 交轴：与磁极轴线垂直。

因为气隙不均匀，磁路磁阻不同：

\[ \boxed{R_{md}<R_{mq}} \]

磁阻越小，磁路越容易通过磁通。

所以直轴电感更大，进而：

\[ \boxed{X_d>X_q} \]

<badge color="success">必须记住</badge>

**凸极同步电机：**

\[ \boxed{X_d>X_q} \]

这里不要把磁阻和电抗的大小关系搞反。

凸极同步电机的功角特性为：

\[ \boxed{ P_e= \frac{3UE_0}{X_d}\sin\delta+ \frac{3U^2}{2} \left(\frac{1}{X_q}-\frac{1}{X_d}\right) \sin2\delta } \]

其中包含两部分：

1. 励磁功率分量：与转子励磁产生的磁场有关。
2. 磁阻功率分量：与直轴、交轴磁阻不相等有关。

因为 \(X_d>X_q\)，所以：

\[ \frac{1}{X_q}-\frac{1}{X_d}>0 \]

这就是凸极同步电机存在磁阻功率的原因。

**一个非常重要的区别：**

隐极电机的功率特性主要是 \(\sin\delta\)，凸极电机还多出一个 \(\sin2\delta\) 项。

# **五、同步发电机的运行特性**

## **1. 空载运行**

发电机转子由原动机拖动，以同步转速旋转。

转子励磁绕组通入直流电流，产生励磁磁场。

磁场切割定子绕组，产生感应电势。

空载时：

\[ I=0 \]

因此端电压近似等于空载电势：

\[ U\approx E_0 \]

通过改变励磁电流 \(I_f\)，可以改变空载电势。

## **2. 负载运行**

接入负载后，定子产生电枢电流，电枢电流产生电枢磁场。

电枢反应根据负载功率因数不同而变化。

| 负载性质 | 电枢反应特点 |
| ---- | ------ |
| 纯阻性  | 主要为交磁  |
| 感性   | 主要为去磁  |
| 容性   | 主要为助磁  |

这里说的是典型分析条件下的主要作用，实际电枢反应也可能包含交磁分量。

**记忆方法：**

- 感性负载：磁场受到削弱。
- 容性负载：磁场得到增强。

## **3. 外特性**

外特性描述的是：

\[ U=f(I),\quad I_f=\text{常数},\ n=\text{常数} \]

即励磁电流和转速不变时，端电压随负载电流变化的关系。

典型趋势：

- 感性负载：端电压通常下降。
- 阻性负载：端电压通常有所下降。
- 容性负载：端电压可能上升。

为什么？

因为电枢反应以及同步电抗压降会影响端电压。

## **4. 调节特性**

调节特性：

\[ I_f=f(I),\quad U=\text{常数},\ n=\text{常数} \]

意思是：负载变化时，为了维持端电压不变，需要如何调整励磁电流。

典型趋势：

- 感性负载增加：需要增加励磁。
- 容性负载增加：通常需要减少励磁。

# **六、同步电动机的运行特性**

同步电动机和同步发电机共享相同的电磁基础，但能量流向不同。

![同步发电机-快懂百科](https://images.openai.com/static-rsc-4/wXBm_jroLo4w5B8SJEp1Ili1eWCwpx-rrP7m1SiFh99-cSFbPnekts0B_fNGBle2GIkPCGajXZohDw4GUtZls0B8s8JYC_26Dm-jn4S4HfegG-1uLkVZ8NXeIQQqB2iFRP-xq9_NCpr_USg4JMZas66zP0dVFfEXUu7o1rC-TNI?purpose=inline)

**同步发电机**

机械能 → 电能

![How Synchronous Condensers Affect Power Factor | Pumps & Systems](https://images.openai.com/static-rsc-4/tSrbPvYh_rY-I6dP-d4ak2Q0-CVh6608cz73332SBP8mvw7U4H_0tAIHhCbadtI7KLUwlIRBrw0uOMMYKbZOsfybLPjWYJzh_J4QTQbplgF6oMIGvfu6bxGqbp1ZCxpvVsaJqZ_PtR9goxEusEzZAiGyEDdW40QXD2oW8NCaOQ8?purpose=inline)

**同步电动机**

电能 → 机械能

## **1. 为什么同步电动机不能直接自行启动？**

这是经典简答题。

启动时，定子旋转磁场以同步转速旋转，而静止转子的磁极受到的电磁转矩方向快速变化。

在一个周期内，转矩正负交替，平均启动转矩为零。

所以：

\[ \boxed{\text{同步电动机通常不能直接自行启动}} \]

常见启动方法：

- 异步启动：利用阻尼绕组产生异步转矩。
- 辅助电动机启动：先拖动转子接近同步转速。
- 变频启动：逐渐提高电源频率，使转子跟随旋转磁场。

## **2. 励磁对功率因数的影响**

这是同步电动机最有特色的考点之一。

在电源电压和机械负载基本不变时，改变励磁电流，可以改变电枢电流及其功率因数。

![Synchronizing an Alternator: A Hands-On Experiment](https://images.openai.com/static-rsc-4/2Y5WZBcqa5kJwCMblwXfVd6qEHH0DYyCV3J14D2SVOdtTm5PuU9skyh0waUE4BjVzXhj3khOgnGr27_usIMJ0KHmIfuRJ3z-x0X3DVIB4DkJrPOVbs8raw6VjnQSQS9m6ap0EyPPnp_EpgW1XnHmBskOpbUUx61MxRd71lyujmk?purpose=inline)

[engineeringdevotion.com](https://www.engineeringdevotion.com/electrical-machines/lab/alternator-synchronization.html?utm_source=chatgpt.com)

**三种励磁状态：**

| 励磁状态 | 电枢电流 | 功率因数 |
| ---- | ---- | ---- |
| 欠励磁  | 较大   | 滞后   |
| 正常励磁 | 较小   | 接近1  |
| 过励磁  | 又增大  | 超前   |

这形成著名的 V 形曲线：

\[ I=f(I_f) \]

电枢电流随励磁电流先减小后增大。

而功率因数曲线呈倒 V 形。

### **这有什么实际意义？**

同步电动机不仅可以提供机械功率，还可以通过励磁调节改变无功功率。

- 欠励磁：从电网吸收无功功率。
- 过励磁：向电网提供无功功率。
- 正常励磁：功率因数接近1。

所以同步电动机可以作为同步调相机使用，用于电网无功功率调节和功率因数改善。

# **七、同步发电机的并联运行**

实际电力系统不可能只依靠一台发电机供电，多台发电机需要并联运行。

并联前必须满足基本条件：

1. 发电机与电网电压有效值相等。
2. 频率相等。
3. 相序相同。
4. 相位相同。

如果条件不满足，合闸时可能出现较大的冲击电流和电磁冲击。

并联后：

- 调整原动机输入功率，主要改变有功功率分配。
- 调整励磁电流，主要改变无功功率分配。

**并联运行的记忆核心**

**原动机功率**

# **P**

有功功率分配

**励磁电流**

# **Q**

无功功率分配

这是电网并联运行分析中的主要控制规律，实际还受到网络阻抗和运行条件影响。

# **八、整章核心公式汇总**

下面这张表建议作为考前公式速查表。

| 知识点    | 核心公式                                                                         |
| ------ | ---------------------------------------------------------------------------- |
| 同步转速   | \(n_1=60f/p=120f/P\)                                                       |
| 转差率    | \(s=(n_1-n)/n_1\)                                                          |
| 同步电抗   | \(X_s=X_\sigma+X_a\)                                                      |
| 发电机方程  | \(\dot E_0=\dot U+(R_a+jX_s)\dot I\)                                       |
| 电动机方程  | \(\dot U=\dot E+(R_a+jX_s)\dot I\)                                         |
| 隐极功率   | \(P_e=3UE_0\sin\delta/X_s\)                                                |
| 隐极最大功率 | \(P_{\max}=3UE_0/X_s\)                                                    |
| 凸极功率   | \(P_e=\frac{3UE_0}{X_d}\sin\delta+\frac{3U^2}{2}(1/X_q-1/X_d)\sin2\delta\) |
| 电磁转矩   | \(T_e=P_e/\Omega_s\)                                                       |
| 机械角速度  | \(\Omega_s=2\pi n_1/60\)                                                   |

注意：

1. 这里的 \(U、E_0\) 均指每相电压。
2. 三相功率公式中的系数3不能遗漏。
3. 忽略电枢电阻时才能直接使用简化功角公式。
4. 凸极电机不能直接套用隐极电机的完整功角公式。

# **九、最容易混淆的十个考点**

| 易错点        | 正确认识                   |
| ---------- | ---------------------- |
| 同步电机是否存在转差 | 稳态转差率为零                |
| 同步电机是否需要励磁 | 转子需要励磁磁场               |
| 同步转速由什么决定  | 电源频率和极数                |
| 隐极与凸极的区别   | 气隙是否均匀                 |
| 凸极磁阻关系     | \(R_{md}\<R_{mq}\) |
| 凸极电抗关系     | \(X_d>X_q\)          |
| 隐极最大功率点    | 理想情况下功角90°             |
| 感性负载电枢反应   | 主要去磁                   |
| 过励磁同步电动机   | 超前功率因数                 |
| 并联运行调节     | 原动机调有功，励磁调无功           |

# **十、整章知识的底层逻辑**

我希望你最终能把下面这条因果链真正理解，而不是单纯背诵。

**转子直流励磁**

产生转子磁场

**定子三相交流电**

产生旋转磁场

**两个磁场相互作用**

形成电磁转矩与功角

**改变机械输入**

改变有功功率

**改变励磁电流**

改变无功功率

# **十一、同步电机综合复习测试**

接下来不急着继续讲新知识，先检查整章掌握程度。

我给你安排一套20分的小型诊断考试，覆盖基本原理、磁路、相量、电磁功率和运行特性。答完后逐题批改，并按照你一直采用的 L0～L5 体系更新掌握度。

**同步电机整章诊断**

20分 · 10题

已作答 0/10

每题2分

**第1题** （2分）\
一台50 Hz、20极同步发电机，其同步转速是多少？

A. 150 r/min

B. 300 r/min

C. 500 r/min

D. 600 r/min

**第2题** （2分）\
同步电机稳定运行时，转子转速与定子旋转磁场转速的关系是？

A. 转子略低于同步转速

B. 转子略高于同步转速

C. 两者相等

D. 取决于负载功率因数

**第3题** （2分）\
通常凸极同步电机的直轴、交轴磁阻和电抗关系正确的是？

A. Rmd>Rmq，Xd>Xq

B. Rmd\<Rmq，Xd>Xq

C. Rmd\<Rmq，Xd\<Xq

D. Rmd>Rmq，Xd\<Xq

**第4题** （2分）\
忽略电枢电阻时，隐极同步发电机的电磁功率最大值出现在？

A. δ=0°

B. δ=30°

C. δ=60°

D. δ=90°

**第5题** （2分）\
同步电动机过励磁运行时，其功率因数通常为？

A. 滞后

B. 超前

C. 等于零

D. 无法确定

**第6题** （2分）\
同步发电机带纯感性负载时，电枢反应主要表现为？

A. 助磁

B. 去磁

C. 交磁

D. 没有电枢反应

**第7题** （2分）\
同步发电机并联运行后，若希望增加其有功功率输出，首先应调整？

A. 励磁电流

B. 原动机输入功率

C. 定子绕组电阻

D. 电网频率

**第8题** （2分）\
关于同步电动机启动，下列说法正确的是？

A. 直接接入额定频率电源即可自行启动

B. 稳态转差率必须大于零

C. 通常需要辅助启动措施

D. 必须先断开转子励磁才能运行

**第9题** （2分）\
忽略电枢电阻时，隐极同步发电机的功率公式中，功角增大（0°至90°），其他参数不变，电磁功率如何变化？

A. 一直减小

B. 一直增大

C. 先增大后减小

D. 保持不变

**第10题** （2分）\
同步电动机励磁电流从欠励磁逐渐增加到过励磁，电枢电流通常如何变化？

A. 一直增加

B. 一直减小

C. 先减小后增加

D. 保持不变

提交并严格批改

**复习后的下一步：** 根据测试结果，我们再进行一套计算与推导题，重点攻克相量图、电压方程、功角特性、凸极电机功率计算和励磁调节。这样才能真正从“记得知识点”走到“会独立解题”。