// Standalone child. Protocol: UTF-8 byte counts and case flag, LF, then three strings.
#define BOOST_REGEX_STANDALONE
#include <boost/regex.hpp>
#include <codecvt>
#include <locale>
#include <iostream>
#include <sstream>
#include <sys/resource.h>
using namespace std;

static string quote(const string& s) {
    string out = "\"";
    for (unsigned char c : s) {
        if (c < 32) {
            char buf[8];
            snprintf(buf, sizeof buf, "\\u%04x", unsigned(c));
            out += buf;
        } else {
            if (c == '"' || c == '\\') out += '\\';
            out += c;
        }
    }
    return out + '"';
}
int main() {
    rlimit cpu{3,4};
    setrlimit(RLIMIT_CPU,&cpu);
    try {
        size_t a,b,c; bool exact;
        if (!(cin >> a >> b >> c >> exact) || cin.get()!='\n' ||
            !a || a>16384 || b>65536 || c>33554432) return 2;
        wstring_convert<codecvt_utf8<wchar_t>> codec;
        auto readString=[&](size_t n){
            string buf(n,0);
            if(!cin.read(buf.data(),n)) throw runtime_error("input");
            return codec.from_bytes(buf);
        };
        auto pattern=readString(a), replacement=readString(b), text=readString(c);
        boost::wregex re;
        try { re.imbue(locale("en_US.UTF-8")); } catch (const runtime_error&) { re.imbue(locale("")); }
        re.assign(pattern, boost::regex::perl | (exact?0:boost::regex::icase));
        ostringstream out;
        out << '[';
        size_t count=0,offset=0,units=0;
        auto advanceTo=[&](size_t target){
            while(offset<target) units+=text[offset++]>65535?2:1;
            return units;
        };
        for(boost::wsregex_iterator it(text.begin(), text.end(), re, boost::match_not_dot_newline),end;it!=end;++it){
            const auto& m=*it;
            if(++count>30000) return 3;
            if(count>1) out << ',';
            auto from=advanceTo(m[0].first-text.begin());
            auto to=advanceTo(m[0].second-text.begin());
            out<<"{\"from\":"<<from<<",\"to\":"<<to<<",\"insert\":"
                <<quote(codec.to_bytes(m.format(replacement,boost::format_all)))<<"}";
            if(out.tellp()>16000000) return 3;
        }
        cout << out.str() << ']';
    } catch (...) { return 1; }
}
