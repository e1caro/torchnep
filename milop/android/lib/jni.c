// Between Java and Go. Text goes as bytes of plain UTF-8: Java's own form of it (GetStringUTFChars) spoils emoji.
#include <jni.h>
#include <stdlib.h>
#include <string.h>

extern char *MilopCall(char *op, char *in);
extern char *MilopWait(void);
extern void MilopFree(char *p);

static char *text(JNIEnv *env, jbyteArray a) {
	jsize n = a ? (*env)->GetArrayLength(env, a) : 0;
	char *s = malloc((size_t)n + 1);
	if (!s) return NULL;
	if (n) (*env)->GetByteArrayRegion(env, a, 0, n, (jbyte *)s);
	s[n] = 0;
	return s;
}

static jbyteArray bytes(JNIEnv *env, char *s) {
	jsize n = (jsize)strlen(s);
	jbyteArray a = (*env)->NewByteArray(env, n);
	if (a) (*env)->SetByteArrayRegion(env, a, 0, n, (const jbyte *)s);
	MilopFree(s);
	return a;
}

JNIEXPORT jbyteArray JNICALL Java_app_milop_Core_call0(JNIEnv *env, jclass c, jbyteArray op, jbyteArray in) {
	(void)c;
	char *o = text(env, op), *i = text(env, in);
	if (!o || !i) { free(o); free(i); return NULL; }
	char *r = MilopCall(o, i);
	free(o);
	free(i);
	return bytes(env, r);
}

JNIEXPORT jbyteArray JNICALL Java_app_milop_Core_wait0(JNIEnv *env, jclass c) {
	(void)c;
	return bytes(env, MilopWait());
}
