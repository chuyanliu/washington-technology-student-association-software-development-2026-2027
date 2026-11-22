<template>
    <template v-if="currentCourse">
        <v-app-bar>
            <v-app-bar-nav-icon icon="mdi-chevron-left"></v-app-bar-nav-icon>
            <v-app-bar-title>Editing: {{ currentCourse.getName() ?? 'Untitled' }}</v-app-bar-title>
        </v-app-bar>

        <div class="flex flex-col gap-5 p-5">
            <v-card class="px-2 py-3">
                <v-card-title>Course Details</v-card-title>
                <v-card-text>
                    <v-text-field label="Course Name"></v-text-field>
                    <v-text-field label="Course Author"></v-text-field>
                </v-card-text>
            </v-card>
            <v-card class="px-2 py-3">
                <v-card-title>Course Lessons</v-card-title>
                <v-card-text class="flex flex-wrap flex-row gap-2.5">
                    <v-btn v-for="lesson in currentCourse.getLessons()" variant="tonal" color="primary">{{ lesson.getName() }}</v-btn>
                    <v-btn variant="tonal" color="success">Add Lesson</v-btn>
                </v-card-text>
            </v-card>
        </div>
    </template>
</template>

<script setup lang="ts">
import { EditorCourse } from '@/core/editor/EditorCourse';
import { onMounted, ref } from 'vue';
import { useDisplay } from 'vuetify';

const { mobile } = useDisplay();

const xml = ref<string | null>(`
<Course id="testCourse" name="Test Course">
  <Lesson id="lesson1" name="1.1: Example Lesson">
    <Page id="page1" name="QUIZ #1: Question Test Page with Embedded HTML">
      <NodeFrame>
        <Quiz id="quiz1" shuffle="true">
           <Question id="question1" shuffle="true">
              <Prompt>This is the <u>content of the prompt</u> <strong>Bold Text</strong> BANANA</Prompt>
              <Answer id="question1.a">apple</Answer>
              <Answer id="question1.b" correct="true">banana</Answer>
              <Answer id="question1.c">cherry</Answer>
              <Answer id="question1.d">dinosaur</Answer>
           </Question>
           <Question id="question2" shuffle="true">
              <Prompt>whats the capital of france</Prompt>
              <Answer id="question2.a" correct="true">oh oui oui oui it is paris</Answer>
              <Answer id="question2.b">washington dc</Answer>
              <Answer id="question2.c">hwfuighofdgklfg</Answer>
              <Answer id="question2.d">hiuhojifpghugoijpreknk</Answer>
           </Question>
        </Quiz>
      </NodeFrame>
      <TextFrame>
        aaargyejiguoiwp
        <p>lorem ipsum dolor sit amet consectetur adipiscing elit quo eu harum et similique in facere exercitation reprehenderit cumque id ex nisi consequatur at sunt repellendus ut praesentium consequat voluptas cupidatat eiusmod ea pariatur rerum id quo laborum aliquip cumque quo dolorem sint dolor voluptas ad placeat dolores est minim officia sint eum deleniti elit cumque aliquip corrupti eiusmod voluptas voluptas imperdiet maxime veniam qui dolor minus illum temporibus mollitia in exercitation voluptatum qui qui repellendus ipsum pariatur est omnis possimus maxime nam assumenda quibusdam nisi irure libero voluptatum dolor nulla reprehenderit est esse et consectetur sint est sed labore pariatur est ullamco aute dolores minus non voluptatum dolores minus adipiscing dolor omnis labore in ut est esse lorem aute sint voluptatum dolor cumque rerum libero id eiusmod sunt repellendus incididunt consequat ut aute ullamco do duis dignissimos nobis sit nobis do et in nostrud veniam eos possimus dolor nam et deserunt ea adipiscing dolores accusamus veniam praesentium vero praesentium dolore in duis libero est do ea sit nulla elit cum eum enim cumque voluptas autem excepteur consectetur optio aute vero irure harum qui nam aliqua officia voluptas ut incididunt duis anim animi adipiscing dolorum dolor nihil dolores voluptate omnis fugiat sit repellendus fugiat aliqua tempore voluptas voluptate cupidatat nisi dolorum voluptas est illum qui iusto blanditiis dignissimos nam occaecat proident ex accusamus ea eos est velit consectetur illum quis adipiscing aut et ut ipsum veniam eiusmod aute nihil velit tempor dignissimos et fugiat est officia est et sunt sed cumque quos facilis voluptate eiusmod soluta autem non nobis nulla excepturi aut dolor dolorem harum omnis provident est blanditiis dolor deserunt praesentium quos reprehenderit facilis in libero placeat cupiditate laborum minim qui tempore anim id provident quod fuga minim deserunt laborum labore qui anim id atque cumque cupiditate fugiat eos possimus ut ullamco deserunt facilis eligendi minim culpa eos rerum eu autem culpa corrupti consequatur qui et cupidatat iusto at id nam qui cum ex blanditiis cupiditate quod sed quidem ex et et pariatur incididunt duis fuga quis deserunt ipsum id velit id facere et quo quidem atque quis proident id non dolorum expedita veniam minus et placeat omnis ut et occaecat ipsum ipsum temporibus excepturi dolorum ea quo dolor voluptate libero occaecat facilis expedita fugiat magna cupidatat et sed vero possimus tempore tempor qui enim rerum est praesentium eum excepturi temporibus cumque qui facere sunt ducimus libero facere culpa ullamco molestias cillum ut fugiat adipiscing excepteur harum non dolore deserunt soluta in blanditiis in blanditiis expedita corrupti odio in at deleniti aut nostrud nostrud aliqua amet blanditiis duis in sint veniam laboris cupidatat deleniti et quo eiusmod elit quod do in blanditiis dolor cumque dolor ipsum quos voluptate imperdiet qui facere omnis quidem esse voluptas tempore dolores praesentium facilis laboris assumenda in voluptas odio ducimus ea accusamus veniam occaecat ad in ex in rerum in ex commodo non non laborum voluptate provident id omnis temporibus nostrud maxime quos id distinctio excepturi ut eos laborum excepturi nulla culpa omnis minim quis</p>
      </TextFrame>
    </Page>
    <Page id="page2" name="Page 1 title">
      <TextFrame>
        aaargyejiguoiwp
        <p>lorem ipsum dolor sit amet consectetur adipiscing elit quo eu harum et similique in facere exercitation reprehenderit cumque id ex nisi consequatur at sunt repellendus ut praesentium consequat voluptas cupidatat eiusmod ea pariatur rerum id quo laborum aliquip cumque quo dolorem sint dolor voluptas ad placeat dolores est minim officia sint eum deleniti elit cumque aliquip corrupti eiusmod voluptas voluptas imperdiet maxime veniam qui dolor minus illum temporibus mollitia in exercitation voluptatum qui qui repellendus ipsum pariatur est omnis possimus maxime nam assumenda quibusdam nisi irure libero voluptatum dolor nulla reprehenderit est esse et consectetur sint est sed labore pariatur est ullamco aute dolores minus non voluptatum dolores minus adipiscing dolor omnis labore in ut est esse lorem aute sint voluptatum dolor cumque rerum libero id eiusmod sunt repellendus incididunt consequat ut aute ullamco do duis dignissimos nobis sit nobis do et in nostrud veniam eos possimus dolor nam et deserunt ea adipiscing dolores accusamus veniam praesentium vero praesentium dolore in duis libero est do ea sit nulla elit cum eum enim cumque voluptas autem excepteur consectetur optio aute vero irure harum qui nam aliqua officia voluptas ut incididunt duis anim animi adipiscing dolorum dolor nihil dolores voluptate omnis fugiat sit repellendus fugiat aliqua tempore voluptas voluptate cupidatat nisi dolorum voluptas est illum qui iusto blanditiis dignissimos nam occaecat proident ex accusamus ea eos est velit consectetur illum quis adipiscing aut et ut ipsum veniam eiusmod aute nihil velit tempor dignissimos et fugiat est officia est et sunt sed cumque quos facilis voluptate eiusmod soluta autem non nobis nulla excepturi aut dolor dolorem harum omnis provident est blanditiis dolor deserunt praesentium quos reprehenderit facilis in libero placeat cupiditate laborum minim qui tempore anim id provident quod fuga minim deserunt laborum labore qui anim id atque cumque cupiditate fugiat eos possimus ut ullamco deserunt facilis eligendi minim culpa eos rerum eu autem culpa corrupti consequatur qui et cupidatat iusto at id nam qui cum ex blanditiis cupiditate quod sed quidem ex et et pariatur incididunt duis fuga quis deserunt ipsum id velit id facere et quo quidem atque quis proident id non dolorum expedita veniam minus et placeat omnis ut et occaecat ipsum ipsum temporibus excepturi dolorum ea quo dolor voluptate libero occaecat facilis expedita fugiat magna cupidatat et sed vero possimus tempore tempor qui enim rerum est praesentium eum excepturi temporibus cumque qui facere sunt ducimus libero facere culpa ullamco molestias cillum ut fugiat adipiscing excepteur harum non dolore deserunt soluta in blanditiis in blanditiis expedita corrupti odio in at deleniti aut nostrud nostrud aliqua amet blanditiis duis in sint veniam laboris cupidatat deleniti et quo eiusmod elit quod do in blanditiis dolor cumque dolor ipsum quos voluptate imperdiet qui facere omnis quidem esse voluptas tempore dolores praesentium facilis laboris assumenda in voluptas odio ducimus ea accusamus veniam occaecat ad in ex in rerum in ex commodo non non laborum voluptate provident id omnis temporibus nostrud maxime quos id distinctio excepturi ut eos laborum excepturi nulla culpa omnis minim quis</p>
      </TextFrame>
    </Page>
    <Page id="page3" name="Page 2 title">
      <TextFrame>
        <p>lorem ipsum dolor sit amet consectetur adipiscing elit quo eu harum et similique in facere exercitation reprehenderit cumque id ex nisi consequatur at sunt repellendus ut praesentium consequat voluptas cupidatat eiusmod ea pariatur rerum id quo laborum aliquip cumque quo dolorem sint dolor voluptas ad placeat dolores est minim officia sint eum deleniti elit cumque aliquip corrupti eiusmod voluptas voluptas imperdiet maxime veniam qui dolor minus illum temporibus mollitia in exercitation voluptatum qui qui repellendus ipsum pariatur est omnis possimus maxime nam assumenda quibusdam nisi irure libero voluptatum dolor nulla reprehenderit est esse et consectetur sint est sed labore pariatur est ullamco aute dolores minus non voluptatum dolores minus adipiscing dolor omnis labore in ut est esse lorem aute sint voluptatum dolor cumque rerum libero id eiusmod sunt repellendus incididunt consequat ut aute ullamco do duis dignissimos nobis sit nobis do et in nostrud veniam eos possimus dolor nam et deserunt ea adipiscing dolores accusamus veniam praesentium vero praesentium dolore in duis libero est do ea sit nulla elit cum eum enim cumque voluptas autem excepteur consectetur optio aute vero irure harum qui nam aliqua officia voluptas ut incididunt duis anim animi adipiscing dolorum dolor nihil dolores voluptate omnis fugiat sit repellendus fugiat aliqua tempore voluptas voluptate cupidatat nisi dolorum voluptas est illum qui iusto blanditiis dignissimos nam occaecat proident ex accusamus ea eos est velit consectetur illum quis adipiscing aut et ut ipsum veniam eiusmod aute nihil velit tempor dignissimos et fugiat est officia est et sunt sed cumque quos facilis voluptate eiusmod soluta autem non nobis nulla excepturi aut dolor dolorem harum omnis provident est blanditiis dolor deserunt praesentium quos reprehenderit facilis in libero placeat cupiditate laborum minim qui tempore anim id provident quod fuga minim deserunt laborum labore qui anim id atque cumque cupiditate fugiat eos possimus ut ullamco deserunt facilis eligendi minim culpa eos rerum eu autem culpa corrupti consequatur qui et cupidatat iusto at id nam qui cum ex blanditiis cupiditate quod sed quidem ex et et pariatur incididunt duis fuga quis deserunt ipsum id velit id facere et quo quidem atque quis proident id non dolorum expedita veniam minus et placeat omnis ut et occaecat ipsum ipsum temporibus excepturi dolorum ea quo dolor voluptate libero occaecat facilis expedita fugiat magna cupidatat et sed vero possimus tempore tempor qui enim rerum est praesentium eum excepturi temporibus cumque qui facere sunt ducimus libero facere culpa ullamco molestias cillum ut fugiat adipiscing excepteur harum non dolore deserunt soluta in blanditiis in blanditiis expedita corrupti odio in at deleniti aut nostrud nostrud aliqua amet blanditiis duis in sint veniam laboris cupidatat deleniti et quo eiusmod elit quod do in blanditiis dolor cumque dolor ipsum quos voluptate imperdiet qui facere omnis quidem esse voluptas tempore dolores praesentium facilis laboris assumenda in voluptas odio ducimus ea accusamus veniam occaecat ad in ex in rerum in ex commodo non non laborum voluptate provident id omnis temporibus nostrud maxime quos id distinctio excepturi ut eos laborum excepturi nulla culpa omnis minim quis</p>
      </TextFrame>
    </Page>
    <Page id="page4" name="Page 3 title">
      <TextFrame>
        <p>lorem ipsum dolor sit amet consectetur adipiscing elit quo eu harum et similique in facere exercitation reprehenderit cumque id ex nisi consequatur at sunt repellendus ut praesentium consequat voluptas cupidatat eiusmod ea pariatur rerum id quo laborum aliquip cumque quo dolorem sint dolor voluptas ad placeat dolores est minim officia sint eum deleniti elit cumque aliquip corrupti eiusmod voluptas voluptas imperdiet maxime veniam qui dolor minus illum temporibus mollitia in exercitation voluptatum qui qui repellendus ipsum pariatur est omnis possimus maxime nam assumenda quibusdam nisi irure libero voluptatum dolor nulla reprehenderit est esse et consectetur sint est sed labore pariatur est ullamco aute dolores minus non voluptatum dolores minus adipiscing dolor omnis labore in ut est esse lorem aute sint voluptatum dolor cumque rerum libero id eiusmod sunt repellendus incididunt consequat ut aute ullamco do duis dignissimos nobis sit nobis do et in nostrud veniam eos possimus dolor nam et deserunt ea adipiscing dolores accusamus veniam praesentium vero praesentium dolore in duis libero est do ea sit nulla elit cum eum enim cumque voluptas autem excepteur consectetur optio aute vero irure harum qui nam aliqua officia voluptas ut incididunt duis anim animi adipiscing dolorum dolor nihil dolores voluptate omnis fugiat sit repellendus fugiat aliqua tempore voluptas voluptate cupidatat nisi dolorum voluptas est illum qui iusto blanditiis dignissimos nam occaecat proident ex accusamus ea eos est velit consectetur illum quis adipiscing aut et ut ipsum veniam eiusmod aute nihil velit tempor dignissimos et fugiat est officia est et sunt sed cumque quos facilis voluptate eiusmod soluta autem non nobis nulla excepturi aut dolor dolorem harum omnis provident est blanditiis dolor deserunt praesentium quos reprehenderit facilis in libero placeat cupiditate laborum minim qui tempore anim id provident quod fuga minim deserunt laborum labore qui anim id atque cumque cupiditate fugiat eos possimus ut ullamco deserunt facilis eligendi minim culpa eos rerum eu autem culpa corrupti consequatur qui et cupidatat iusto at id nam qui cum ex blanditiis cupiditate quod sed quidem ex et et pariatur incididunt duis fuga quis deserunt ipsum id velit id facere et quo quidem atque quis proident id non dolorum expedita veniam minus et placeat omnis ut et occaecat ipsum ipsum temporibus excepturi dolorum ea quo dolor voluptate libero occaecat facilis expedita fugiat magna cupidatat et sed vero possimus tempore tempor qui enim rerum est praesentium eum excepturi temporibus cumque qui facere sunt ducimus libero facere culpa ullamco molestias cillum ut fugiat adipiscing excepteur harum non dolore deserunt soluta in blanditiis in blanditiis expedita corrupti odio in at deleniti aut nostrud nostrud aliqua amet blanditiis duis in sint veniam laboris cupidatat deleniti et quo eiusmod elit quod do in blanditiis dolor cumque dolor ipsum quos voluptate imperdiet qui facere omnis quidem esse voluptas tempore dolores praesentium facilis laboris assumenda in voluptas odio ducimus ea accusamus veniam occaecat ad in ex in rerum in ex commodo non non laborum voluptate provident id omnis temporibus nostrud maxime quos id distinctio excepturi ut eos laborum excepturi nulla culpa omnis minim quis</p>
      </TextFrame>
    </Page>
  </Lesson>
  <Lesson id="lesson2" name="1.2: Next steps">
    <Page id="page1" name="Page 1 title">
      <TextFrame>
        aaargyejiguoiwp
        <p>test test test test test test test test test test test test test test test test test test test test test</p>
      </TextFrame>
    </Page>
    <Page id="page2" name="Page 2 title">
      <TextFrame>
        <p>zaqwsxefvtgbyhnujimko,pl</p>
      </TextFrame>
    </Page>
    <Page id="page3" name="Page 3 title">
      <TextFrame>
        <p>1234567899876543424567898765432245678</p>
      </TextFrame>
    </Page>
  </Lesson>
</Course>   
  
`);

const unsavedChanges = ref<boolean>(false);

const currentCourse = ref<EditorCourse>();

onMounted(() => {
    if (!xml.value) return;

    currentCourse.value = new EditorCourse();
    currentCourse.value.parse(xml.value);

    console.log(currentCourse.value);
});
</script>